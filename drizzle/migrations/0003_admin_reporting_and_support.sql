CREATE FUNCTION public.admin_overview() RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
SELECT jsonb_build_object(
 'users',(SELECT count(*) FROM auth.users),
 'brands',(SELECT count(*) FROM brands WHERE active AND NOT EXISTS(SELECT 1 FROM brand_controls c WHERE c.brand_id=brands.id AND c.suspended)),
 'devices',(SELECT count(*) FROM devices WHERE active AND last_seen_at>now()-interval '10 minutes'),
 'live_volume',(SELECT coalesce(sum(amount),0) FROM payments WHERE mode='live' AND status='paid'),
 'today_volume',(SELECT coalesce(sum(amount),0) FROM payments WHERE mode='live' AND status='paid' AND (paid_at AT TIME ZONE 'Asia/Dhaka')::date=(now() AT TIME ZONE 'Asia/Dhaka')::date),
 'successful',(SELECT count(*) FROM payments WHERE mode='live' AND status='paid'),
 'pending',(SELECT count(*) FROM payments WHERE mode='live' AND status IN ('pending','verifying') AND expires_at>now()),
 'failed_webhooks',(SELECT count(*) FROM webhook_deliveries WHERE NOT success),
 'merchant_volumes',coalesce((SELECT jsonb_object_agg(merchant_id,total) FROM(SELECT merchant_id,sum(amount) total FROM payments WHERE mode='live' AND status='paid' GROUP BY merchant_id)v),'{}'::jsonb),
 'brand_volumes',coalesce((SELECT jsonb_object_agg(brand_id,total) FROM(SELECT brand_id,sum(amount) total FROM payments WHERE mode='live' AND status='paid' AND brand_id IS NOT NULL GROUP BY brand_id)v),'{}'::jsonb),
 'daily',coalesce((SELECT jsonb_agg(jsonb_build_object('day',x.date_label,'amount',x.amount) ORDER BY x.date_label) FROM(SELECT s.sale_date::date::text AS date_label,coalesce(sum(p.amount),0) AS amount FROM generate_series((now() AT TIME ZONE 'Asia/Dhaka')::date-13,(now() AT TIME ZONE 'Asia/Dhaka')::date,interval '1 day') AS s(sale_date) LEFT JOIN payments p ON (p.paid_at AT TIME ZONE 'Asia/Dhaka')::date=s.sale_date::date AND p.mode='live' AND p.status='paid' GROUP BY s.sale_date)x),'[]'::jsonb),
 'providers',coalesce((SELECT jsonb_agg(x) FROM(SELECT provider,count(*) AS count,sum(amount) AS amount FROM payments WHERE status='paid' AND mode='live' GROUP BY provider)x),'[]'::jsonb)
);
$$;
REVOKE ALL ON FUNCTION public.admin_overview() FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.admin_overview() TO service_role;
CREATE FUNCTION public.admin_set_support(_token_hash text,_url text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE sid uuid;
BEGIN
 SELECT s.id INTO sid FROM admin_sessions s JOIN user_roles r ON s.user_id=r.user_id AND r.role='owner_admin' WHERE s.token_hash=_token_hash AND NOT s.revoked AND s.expires_at>now();
 IF sid IS NULL THEN RAISE EXCEPTION 'Admin access required'; END IF;
 IF _url<>'' AND _url !~ '^https://t\.me/[A-Za-z0-9_+\-]{3,100}$' THEN RAISE EXCEPTION 'Invalid Telegram URL'; END IF;
 UPDATE platform_support SET telegram_url=_url,updated_at=now() WHERE id=true;
 INSERT INTO admin_audit_logs(session_id,action,entity_type,changes) VALUES(sid,'update','platform_support',jsonb_build_object('telegram_url',_url));
END $$;
REVOKE ALL ON FUNCTION public.admin_set_support(text,text) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.admin_set_support(text,text) TO service_role;
CREATE FUNCTION public.assert_gateway_enabled(_merchant_id uuid,_brand_id uuid DEFAULT NULL) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT NOT EXISTS(SELECT 1 FROM merchant_controls WHERE merchant_id=_merchant_id AND suspended) AND (_brand_id IS NULL OR (NOT EXISTS(SELECT 1 FROM brand_controls WHERE brand_id=_brand_id AND suspended) AND EXISTS(SELECT 1 FROM brands WHERE id=_brand_id AND merchant_id=_merchant_id AND active)));
$$;
REVOKE ALL ON FUNCTION public.assert_gateway_enabled(uuid,uuid) FROM PUBLIC,anon,authenticated; GRANT EXECUTE ON FUNCTION public.assert_gateway_enabled(uuid,uuid) TO service_role;