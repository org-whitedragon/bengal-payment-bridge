CREATE TABLE public.user_roles (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL, role text NOT NULL CHECK(role = 'owner_admin'), UNIQUE(user_id, role));
GRANT SELECT ON public.user_roles TO authenticated; GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_role_read ON public.user_roles FOR SELECT TO authenticated USING(user_id = auth.uid());
INSERT INTO public.user_roles(user_id,role) VALUES ('a3dfd581-80dd-44da-b331-d82ae0bdf164','owner_admin');
CREATE TABLE public.admin_sessions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, token_hash text UNIQUE NOT NULL, expires_at timestamptz NOT NULL, revoked boolean NOT NULL DEFAULT false, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.admin_sessions TO service_role; ALTER TABLE public.admin_sessions ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.admin_login_limits (key_hash text PRIMARY KEY, window_start timestamptz NOT NULL DEFAULT now(), attempts integer NOT NULL DEFAULT 0);
GRANT ALL ON public.admin_login_limits TO service_role; ALTER TABLE public.admin_login_limits ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.admin_audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), session_id uuid, action text NOT NULL, entity_type text NOT NULL, entity_id text, changes jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.admin_audit_logs TO service_role; ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.merchant_controls (merchant_id uuid PRIMARY KEY REFERENCES public.merchants(id) ON DELETE CASCADE, suspended boolean NOT NULL DEFAULT false);
GRANT ALL ON public.merchant_controls TO service_role; ALTER TABLE public.merchant_controls ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.brand_controls (brand_id uuid PRIMARY KEY REFERENCES public.brands(id) ON DELETE CASCADE, suspended boolean NOT NULL DEFAULT false);
GRANT ALL ON public.brand_controls TO service_role; ALTER TABLE public.brand_controls ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.platform_support (id boolean PRIMARY KEY DEFAULT true CHECK(id), telegram_url text NOT NULL DEFAULT '', updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.platform_support TO anon, authenticated; GRANT ALL ON public.platform_support TO service_role; ALTER TABLE public.platform_support ENABLE ROW LEVEL SECURITY;
CREATE POLICY support_public_read ON public.platform_support FOR SELECT TO anon, authenticated USING(true);
INSERT INTO public.platform_support(id) VALUES(true);
CREATE FUNCTION public.consume_admin_login(_key text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 INSERT INTO public.admin_login_limits(key_hash,attempts) VALUES(_key,1) ON CONFLICT(key_hash) DO UPDATE SET attempts=CASE WHEN admin_login_limits.window_start < now()-interval '15 minutes' THEN 1 ELSE admin_login_limits.attempts+1 END, window_start=CASE WHEN admin_login_limits.window_start < now()-interval '15 minutes' THEN now() ELSE admin_login_limits.window_start END RETURNING attempts INTO n;
 RETURN n <= 10;
END $$;
REVOKE ALL ON FUNCTION public.consume_admin_login(text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.consume_admin_login(text) TO service_role;
CREATE FUNCTION public.enforce_gateway_controls() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF EXISTS(SELECT 1 FROM public.merchant_controls WHERE merchant_id=NEW.merchant_id AND suspended) THEN RAISE EXCEPTION 'Gateway account suspended'; END IF;
 IF TG_TABLE_NAME='payments' AND NEW.brand_id IS NOT NULL THEN
  IF EXISTS(SELECT 1 FROM public.brand_controls WHERE brand_id=NEW.brand_id AND suspended) OR EXISTS(SELECT 1 FROM public.brands WHERE id=NEW.brand_id AND NOT active) THEN RAISE EXCEPTION 'Brand suspended'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER payment_gateway_controls BEFORE INSERT OR UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.enforce_gateway_controls();
CREATE TRIGGER device_gateway_controls BEFORE INSERT ON public.device_transactions FOR EACH ROW EXECUTE FUNCTION public.enforce_gateway_controls();
CREATE FUNCTION public.admin_edit(_token_hash text,_entity text,_id uuid,_patch jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid uuid; allowed text[]; tbl text; k text; cols text;
BEGIN
 SELECT s.id INTO sid FROM public.admin_sessions s JOIN public.user_roles r ON r.user_id=s.user_id AND r.role='owner_admin' WHERE s.token_hash=_token_hash AND NOT s.revoked AND s.expires_at>now();
 IF sid IS NULL THEN RAISE EXCEPTION 'Admin access required'; END IF;
 CASE _entity
 WHEN 'merchants' THEN tbl:='merchants'; allowed:=ARRAY['business_name','custom_domain','match_window_minutes'];
 WHEN 'brands' THEN tbl:='brands'; allowed:=ARRAY['name','domain','support_email','mobile_number','active'];
 WHEN 'devices' THEN tbl:='devices'; allowed:=ARRAY['name','active'];
 WHEN 'payment_numbers' THEN tbl:='payment_numbers'; allowed:=ARRAY['number','daily_limit','priority','active'];
 WHEN 'api_keys' THEN tbl:='api_keys'; allowed:=ARRAY['revoked'];
 WHEN 'merchant_controls' THEN
 IF EXISTS(SELECT 1 FROM public.merchants m JOIN public.user_roles r ON m.owner_id=r.user_id WHERE m.id=_id AND r.role='owner_admin') THEN RAISE EXCEPTION 'Owner account is protected'; END IF;
 IF jsonb_typeof(_patch->'suspended') <> 'boolean' THEN RAISE EXCEPTION 'Invalid status'; END IF;
 INSERT INTO public.merchant_controls(merchant_id,suspended) VALUES(_id,(_patch->>'suspended')::boolean) ON CONFLICT(merchant_id) DO UPDATE SET suspended=excluded.suspended;
 WHEN 'brand_controls' THEN
 IF jsonb_typeof(_patch->'suspended') <> 'boolean' THEN RAISE EXCEPTION 'Invalid status'; END IF;
 INSERT INTO public.brand_controls(brand_id,suspended) VALUES(_id,(_patch->>'suspended')::boolean) ON CONFLICT(brand_id) DO UPDATE SET suspended=excluded.suspended;
 ELSE RAISE EXCEPTION 'Unsupported entity'; END CASE;
 IF tbl IS NOT NULL THEN
 IF _patch='{}'::jsonb THEN RAISE EXCEPTION 'Empty update'; END IF;
 FOR k IN SELECT jsonb_object_keys(_patch) LOOP
 IF NOT k=ANY(allowed) THEN RAISE EXCEPTION 'Unsupported field'; END IF;
 cols:=concat_ws(', ',cols,format('%I = v.%I',k,k));
 END LOOP;
 EXECUTE format('UPDATE public.%I t SET %s FROM jsonb_populate_record(NULL::public.%I, $1) v WHERE t.id=$2',tbl,cols,tbl) USING _patch,_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Record not found'; END IF;
 END IF;
 INSERT INTO public.admin_audit_logs(session_id,action,entity_type,entity_id,changes) VALUES(sid,'update',_entity,_id::text,_patch);
END $$;
REVOKE ALL ON FUNCTION public.admin_edit(text,text,uuid,jsonb) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.admin_edit(text,text,uuid,jsonb) TO service_role;