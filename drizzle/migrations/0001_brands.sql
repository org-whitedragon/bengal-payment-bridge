create table public.brands (
  id uuid primary key default gen_random_uuid(),
  merchant_id uuid not null references public.merchants(id) on delete cascade,
  name text not null,
  slug text not null unique,
  domain text,
  mobile_number text,
  whatsapp_number text,
  facebook_id text,
  support_email text,
  page_design text not null default 'v1',
  page_language text not null default 'bn' check (page_language in ('bn','en')),
  currency text not null default 'BDT',
  charge_type text not null default 'flat' check (charge_type in ('flat','percent')),
  charge_amount numeric not null default 0,
  mail_service boolean not null default true,
  payment_pending boolean not null default false,
  active boolean not null default true,
  custom_css text,
  custom_js text,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.brands to authenticated;
grant all on public.brands to service_role;
alter table public.brands enable row level security;
create policy "own brands" on public.brands for all to authenticated using (merchant_id = public.my_merchant_id()) with check (merchant_id = public.my_merchant_id());

alter table public.api_keys add column brand_id uuid references public.brands(id) on delete cascade;
alter table public.payment_numbers add column brand_id uuid references public.brands(id) on delete cascade;
alter table public.payments add column brand_id uuid references public.brands(id) on delete set null;
create index payment_numbers_brand on public.payment_numbers(brand_id);