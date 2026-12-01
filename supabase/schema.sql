-- BANCO ÁUREA | Execute este arquivo inteiro no SQL Editor do Supabase.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  cpf text unique,
  phone text,
  role text not null default 'client' check (role in ('client', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_products (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  min_amount numeric(12,2) not null default 500 check (min_amount > 0),
  max_amount numeric(12,2) not null default 20000 check (max_amount >= min_amount),
  min_installments integer not null default 3 check (min_installments > 0),
  max_installments integer not null default 36 check (max_installments >= min_installments),
  monthly_interest numeric(7,4) not null default 2.5 check (monthly_interest >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.credit_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.credit_products(id),
  requested_amount numeric(12,2) not null check (requested_amount > 0),
  installments integer not null check (installments between 1 and 120),
  monthly_income numeric(12,2) not null check (monthly_income > 0),
  employment_type text not null,
  purpose text not null,
  status text not null default 'pending' check (status in ('pending', 'under_review', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_analysis (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.credit_requests(id) on delete cascade,
  analyst_id uuid not null references public.profiles(id),
  decision text not null check (decision in ('approved', 'rejected')),
  approved_amount numeric(12,2),
  monthly_interest numeric(7,4),
  installments integer,
  justification text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.credit_contracts (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.credit_requests(id) on delete cascade,
  client_id uuid not null references public.profiles(id),
  principal numeric(12,2) not null check (principal > 0),
  monthly_interest numeric(7,4) not null check (monthly_interest >= 0),
  installments integer not null check (installments > 0),
  installment_amount numeric(12,2) not null check (installment_amount > 0),
  total_amount numeric(12,2) not null check (total_amount > 0),
  created_at timestamptz not null default now()
);

create index if not exists credit_requests_user_id_idx on public.credit_requests(user_id);
create index if not exists credit_requests_status_idx on public.credit_requests(status);
create index if not exists credit_requests_created_at_idx on public.credit_requests(created_at desc);

-- Perfil automático no cadastro. role sempre começa como client.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, cpf, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(regexp_replace(coalesce(new.raw_user_meta_data ->> 'cpf', ''), '\D', '', 'g'), ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    'client'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at before update on public.profiles
for each row execute procedure public.set_updated_at();

drop trigger if exists credit_requests_updated_at on public.credit_requests;
create trigger credit_requests_updated_at before update on public.credit_requests
for each row execute procedure public.set_updated_at();

insert into public.credit_products (name, description, min_amount, max_amount, min_installments, max_installments, monthly_interest)
values ('Empréstimo Pessoal', 'Crédito pessoal com parcelas fixas para fins demonstrativos.', 500, 20000, 3, 36, 2.5)
on conflict (name) do nothing;

alter table public.profiles enable row level security;
alter table public.credit_products enable row level security;
alter table public.credit_requests enable row level security;
alter table public.credit_analysis enable row level security;
alter table public.credit_contracts enable row level security;

-- Helper seguro: consulta o papel sem recursão na policy de profiles.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Profiles: cada usuário vê o próprio perfil; admins veem todos.
drop policy if exists "profiles_select_own_or_admin" on public.profiles;
create policy "profiles_select_own_or_admin" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or public.is_admin());

-- Não há policy de update/insert pública para profiles: papel não pode ser alterado pelo cliente.
drop policy if exists "products_read_authenticated" on public.credit_products;
create policy "products_read_authenticated" on public.credit_products
for select to authenticated
using (active = true or public.is_admin());

drop policy if exists "requests_select_own_or_admin" on public.credit_requests;
create policy "requests_select_own_or_admin" on public.credit_requests
for select to authenticated
using (user_id = (select auth.uid()) or public.is_admin());

drop policy if exists "requests_insert_own_pending" on public.credit_requests;
create policy "requests_insert_own_pending" on public.credit_requests
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and status = 'pending'
);

drop policy if exists "requests_update_own_pending" on public.credit_requests;
create policy "requests_update_own_pending" on public.credit_requests
for update to authenticated
using (user_id = (select auth.uid()) and status = 'pending')
with check (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists "requests_delete_own_pending" on public.credit_requests;
create policy "requests_delete_own_pending" on public.credit_requests
for delete to authenticated
using (user_id = (select auth.uid()) and status = 'pending');

drop policy if exists "requests_admin_update" on public.credit_requests;
create policy "requests_admin_update" on public.credit_requests
for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "analysis_select_owner_or_admin" on public.credit_analysis;
create policy "analysis_select_owner_or_admin" on public.credit_analysis
for select to authenticated
using (
  public.is_admin() or exists (
    select 1 from public.credit_requests r
    where r.id = request_id and r.user_id = (select auth.uid())
  )
);

drop policy if exists "contracts_select_owner_or_admin" on public.credit_contracts;
create policy "contracts_select_owner_or_admin" on public.credit_contracts
for select to authenticated
using (client_id = (select auth.uid()) or public.is_admin());

-- RPC transacional: somente admin pode decidir; análise e contrato são gravados atomicamente.
create or replace function public.review_credit_request(
  p_request_id uuid,
  p_decision text,
  p_justification text,
  p_approved_amount numeric default null,
  p_monthly_interest numeric default null,
  p_installments integer default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_request public.credit_requests%rowtype;
  v_payment numeric(12,2);
  v_total numeric(12,2);
  v_rate numeric;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Acesso negado: somente administradores podem analisar solicitações.';
  end if;

  if p_decision not in ('approved', 'rejected') then
    raise exception 'Decisão inválida.';
  end if;

  if length(trim(coalesce(p_justification, ''))) < 5 then
    raise exception 'Informe uma justificativa com pelo menos 5 caracteres.';
  end if;

  select * into v_request
  from public.credit_requests
  where id = p_request_id
  for update;

  if not found then
    raise exception 'Solicitação não encontrada.';
  end if;

  if v_request.status not in ('pending', 'under_review') then
    raise exception 'Esta solicitação já foi finalizada.';
  end if;

  if p_decision = 'approved' then
    if p_approved_amount is null or p_approved_amount <= 0
       or p_approved_amount > v_request.requested_amount then
      raise exception 'Valor aprovado inválido.';
    end if;
    if p_monthly_interest is null or p_monthly_interest < 0 or p_monthly_interest > 100 then
      raise exception 'Taxa mensal inválida.';
    end if;
    if p_installments is null or p_installments < 1 or p_installments > 120 then
      raise exception 'Quantidade de parcelas inválida.';
    end if;

    v_rate := p_monthly_interest / 100.0;
    if v_rate = 0 then
      v_payment := p_approved_amount / p_installments;
    else
      v_payment := p_approved_amount * (v_rate * power(1 + v_rate, p_installments))
                   / (power(1 + v_rate, p_installments) - 1);
    end if;
    v_total := v_payment * p_installments;

    insert into public.credit_analysis
      (request_id, analyst_id, decision, approved_amount, monthly_interest, installments, justification)
    values
      (p_request_id, auth.uid(), p_decision, p_approved_amount, p_monthly_interest, p_installments, trim(p_justification));

    update public.credit_requests set status = 'approved' where id = p_request_id;

    insert into public.credit_contracts
      (request_id, client_id, principal, monthly_interest, installments, installment_amount, total_amount)
    values
      (p_request_id, v_request.user_id, p_approved_amount, p_monthly_interest, p_installments, round(v_payment, 2), round(v_total, 2));
  else
    insert into public.credit_analysis
      (request_id, analyst_id, decision, justification)
    values
      (p_request_id, auth.uid(), p_decision, trim(p_justification));

    update public.credit_requests set status = 'rejected' where id = p_request_id;
  end if;
end;
$$;

revoke all on function public.review_credit_request(uuid, text, text, numeric, numeric, integer) from public;
grant execute on function public.review_credit_request(uuid, text, text, numeric, numeric, integer) to authenticated;

-- Grants explícitos para operações protegidas por RLS.
grant select on public.profiles, public.credit_products, public.credit_requests, public.credit_analysis, public.credit_contracts to authenticated;
grant insert, update, delete on public.credit_requests to authenticated;
