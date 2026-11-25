
create table public.merchants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique,
  business_name text not null default 'My Business',
  slug text not null unique,
  logo_url text,
  primary_color text not null default '#E2136E',
  accent_color text not null default '#0F172A',
  custom_domain text,
  webhook_url text,
  webhook_secret text not null default encode(gen_random_bytes(24),'hex'),
  match_window_minutes int not null default 30,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.merchants to authenticated;
grant all on public.merchants to service_role;
alter table public.merchants enable row level security;
create policy "own merchant select" on public.merchants for select to authenticated using (owner_id = auth.uid());
create policy "own merchant update" on public.merchants for update to authenticated using (owner_id = auth.uid());

create or replace function public.my_merchant_id() returns uuid language sql stable security definer set search_path = public as $$
  select id from public.merchants where owner_id = auth.uid() limit 1
$$;

create table public.api_keys (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  mode text not null check (mode in ('live','test')),
  label text not null default 'Default',
  key_prefix text not null,
  key_hash text not null unique,
  revoked boolean not null default false,
  last_used_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.api_keys to authenticated;
grant all on public.api_keys to service_role;
alter table public.api_keys enable row level security;
create policy "own keys" on public.api_keys for all to authenticated using (merchant_id = public.my_merchant_id()) with check (merchant_id = public.my_merchant_id());

create table public.devices (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  name text not null,
  secret_prefix text not null,
  secret_hash text not null unique,
  active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.devices to authenticated;
grant all on public.devices to service_role;
alter table public.devices enable row level security;
create policy "own devices" on public.devices for all to authenticated using (merchant_id = public.my_merchant_id()) with check (merchant_id = public.my_merchant_id());

create table public.payment_numbers (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  provider text not null check (provider in ('bkash','nagad','rocket','upay')),
  number text not null,
  account_type text not null default 'send_money' check (account_type in ('send_money','cash_out','payment')),
  daily_limit numeric not null default 25000,
  used_today numeric not null default 0,
  usage_date date not null default current_date,
  active boolean not null default true,
  priority int not null default 0,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.payment_numbers to authenticated;
grant all on public.payment_numbers to service_role;
alter table public.payment_numbers enable row level security;
create policy "own numbers" on public.payment_numbers for all to authenticated using (merchant_id = public.my_merchant_id()) with check (merchant_id = public.my_merchant_id());

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  mode text not null default 'live' check (mode in ('live','test')),
  amount numeric not null check (amount > 0),
  currency text not null default 'BDT',
  status text not null default 'pending' check (status in ('pending','verifying','paid','expired','failed')),
  provider text,
  payment_number_id uuid references public.payment_numbers(id) on delete set null,
  payment_number text,
  trx_id text,
  invoice_id text,
  customer_name text,
  customer_phone text,
  description text,
  success_url text,
  cancel_url text,
  metadata jsonb not null default '{}'::jsonb,
  link_id uuid,
  expires_at timestamptz not null default now() + interval '30 minutes',
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index payments_paid_trx_unique on public.payments(merchant_id, provider, trx_id) where status = 'paid';
create index payments_merchant_created on public.payments(merchant_id, created_at desc);
grant select, insert, update on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "own payments" on public.payments for all to authenticated using (merchant_id = public.my_merchant_id()) with check (merchant_id = public.my_merchant_id());

create table public.device_transactions (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  device_id uuid references public.devices(id) on delete set null,
  provider text not null,
  amount numeric not null,
  trx_id text not null,
  sender text,
  received_at timestamptz not null default now(),
  simulated boolean not null default false,
  matched_payment_id uuid references public.payments(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (merchant_id, provider, trx_id)
);
grant select on public.device_transactions to authenticated;
grant all on public.device_transactions to service_role;
alter table public.device_transactions enable row level security;
create policy "own device trx" on public.device_transactions for select to authenticated using (merchant_id = public.my_merchant_id());

create table public.webhook_deliveries (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete cascade,
  url text not null,
  event text not null,
  status_code int,
  success boolean not null default false,
  response_body text,
  signature text,
  payload jsonb,
  created_at timestamptz not null default now()
);
grant select on public.webhook_deliveries to authenticated;
grant all on public.webhook_deliveries to service_role;
alter table public.webhook_deliveries enable row level security;
create policy "own deliveries" on public.webhook_deliveries for select to authenticated using (merchant_id = public.my_merchant_id());

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete set null,
  mode text not null default 'live',
  entry_type text not null check (entry_type in ('credit','debit')),
  amount numeric not null,
  description text,
  created_at timestamptz not null default now()
);
grant select on public.ledger_entries to authenticated;
grant all on public.ledger_entries to service_role;
alter table public.ledger_entries enable row level security;
create policy "own ledger" on public.ledger_entries for select to authenticated using (merchant_id = public.my_merchant_id());

create table public.payment_links (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  slug text not null unique default substr(md5(random()::text),1,10),
  title text not null,
  description text,
  amount numeric not null check (amount > 0),
  mode text not null default 'live' check (mode in ('live','test')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.payment_links to authenticated;
grant all on public.payment_links to service_role;
alter table public.payment_links enable row level security;
create policy "own links" on public.payment_links for all to authenticated using (merchant_id = public.my_merchant_id()) with check (merchant_id = public.my_merchant_id());

-- auto-create merchant on signup
create or replace function public.handle_new_merchant() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.merchants(owner_id, business_name, slug)
  values (new.id, coalesce(new.raw_user_meta_data->>'business_name', split_part(new.email,'@',1)), substr(md5(new.id::text || random()::text),1,10))
  on conflict (owner_id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created_merchant after insert on auth.users for each row execute function public.handle_new_merchant();

-- atomic matcher: returns matched device trx id or null
create or replace function public.try_match_payment(_payment_id uuid) returns uuid language plpgsql security definer set search_path = public as $$
declare p public.payments; d public.device_transactions; m public.merchants;
begin
  select * into p from public.payments where id = _payment_id for update;
  if p.id is null or p.status not in ('pending','verifying') or p.trx_id is null or p.provider is null then return null; end if;
  select * into m from public.merchants where id = p.merchant_id;
  select * into d from public.device_transactions
    where merchant_id = p.merchant_id and provider = p.provider and upper(trx_id) = upper(p.trx_id)
      and matched_payment_id is null and amount = p.amount
      and received_at >= p.created_at - make_interval(mins => m.match_window_minutes)
      and received_at <= now() + interval '5 minutes'
      and simulated = (p.mode = 'test')
    for update skip locked limit 1;
  if d.id is null then return null; end if;
  update public.device_transactions set matched_payment_id = p.id where id = d.id;
  update public.payments set status = 'paid', paid_at = now() where id = p.id;
  if p.payment_number_id is not null then
    update public.payment_numbers set used_today = case when usage_date = current_date then used_today + p.amount else p.amount end, usage_date = current_date where id = p.payment_number_id;
  end if;
  insert into public.ledger_entries(merchant_id, payment_id, mode, entry_type, amount, description)
    values (p.merchant_id, p.id, p.mode, 'credit', p.amount, upper(p.provider) || ' payment ' || p.trx_id);
  return d.id;
end $$;
revoke execute on function public.try_match_payment(uuid) from public, anon, authenticated;
grant execute on function public.try_match_payment(uuid) to service_role;
