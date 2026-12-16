-- =====================================================================================
-- Follow-up do Corretor: acesso liberado automaticamente pela compra na Cakto.
--
-- Requer a 0021. Só acréscimos: nenhuma tabela, coluna ou dado existente é apagado.
-- Reversão: supabase/rollback/0022_followup_compras_down.sql
--
-- 1. Compras recebidas da Cakto (webhook → função cakto-webhook → followup_record_purchase).
--    Cada pedido aprovado vira um acesso de uso único, ligado ao e-mail do comprador.
-- 2. create_followup_account aceita: e-mail da compra (padrão, automático) ou código manual (0021).
-- 3. Reembolso ou chargeback: a conta criada por aquele pedido fica suspensa (reversível na Central).
-- =====================================================================================

create table if not exists private.followup_purchases (
  order_id text primary key check (char_length(order_id) between 1 and 80),
  ref_id text check (char_length(ref_id) <= 40),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 254),
  name text check (char_length(name) <= 160),
  phone text check (char_length(phone) <= 20),
  product_id text check (char_length(product_id) <= 80),
  amount numeric(12, 2),
  payment_method text check (char_length(payment_method) <= 30),
  status text not null check (status in ('paid', 'refunded', 'chargeback')),
  redeemed_by uuid,
  redeemed_at timestamptz,
  tenant_id uuid references public.tenants (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists followup_purchases_email_idx on private.followup_purchases (lower(email));
revoke all on private.followup_purchases from public, anon, authenticated;

-- Só o servidor (função cakto-webhook, com a chave de serviço) registra compras.
create or replace function public.followup_record_purchase(
  p_order_id text,
  p_event text,
  p_email text,
  p_name text default null,
  p_phone text default null,
  p_product_id text default null,
  p_amount numeric default null,
  p_payment_method text default null,
  p_ref_id text default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_status text;
  v_row private.followup_purchases;
begin
  v_status := case p_event
    when 'purchase_approved' then 'paid'
    when 'refund' then 'refunded'
    when 'chargeback' then 'chargeback'
  end;
  if v_status is null then
    return 'ignored';
  end if;
  if coalesce(trim(p_order_id), '') = '' or coalesce(trim(p_email), '') = '' then
    raise exception 'invalid purchase' using errcode = '22023';
  end if;

  insert into private.followup_purchases (order_id, ref_id, email, name, phone, product_id, amount, payment_method, status)
  values (trim(p_order_id), nullif(trim(p_ref_id), ''), lower(trim(p_email)), left(nullif(trim(p_name), ''), 160),
          left(nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), ''), 20), nullif(trim(p_product_id), ''),
          p_amount, left(nullif(trim(p_payment_method), ''), 30), v_status)
  on conflict (order_id) do update set
    -- Reembolso/chargeback vencem; uma aprovação repetida não "desfaz" um reembolso.
    status = case when private.followup_purchases.status = 'paid' then excluded.status else private.followup_purchases.status end,
    updated_at = now()
  returning * into v_row;

  if v_row.status <> 'paid' and v_row.tenant_id is not null then
    update public.tenants set status = 'suspended' where id = v_row.tenant_id and status = 'active';
    insert into public.platform_audit_log (tenant_id, action, detail)
    values (v_row.tenant_id, 'followup_access_suspended', jsonb_build_object('order', v_row.order_id, 'reason', v_row.status));
  end if;
  return v_row.status;
end $$;
revoke execute on function public.followup_record_purchase(text, text, text, text, text, text, numeric, text, text) from public, anon, authenticated;
grant execute on function public.followup_record_purchase(text, text, text, text, text, text, numeric, text, text) to service_role;

-- Criação da conta: sem código, usa a compra aprovada (e ainda não usada) do e-mail da conta.
-- Mesmas validações e mesmo limite de tentativas da 0021.
create or replace function public.create_followup_account(
  p_code text,
  p_name text,
  p_whatsapp text default null,
  p_city text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_name text := trim(p_name);
  v_phone text := nullif(regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g'), '');
  v_city text := nullif(trim(p_city), '');
  v_code private.followup_access_codes;
  v_purchase private.followup_purchases;
  v_slug text;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if exists (select 1 from public.tenant_members where user_id = v_user) then
    return jsonb_build_object('ok', false, 'error', 'already_has_account');
  end if;
  if v_name is null or char_length(v_name) not between 2 and 120 then
    return jsonb_build_object('ok', false, 'error', 'invalid_name');
  end if;
  if v_phone is not null and v_phone !~ '^[0-9]{10,13}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_whatsapp');
  end if;
  if v_city is not null and char_length(v_city) > 80 then
    return jsonb_build_object('ok', false, 'error', 'invalid_city');
  end if;
  if (select count(*) from private.followup_redeem_attempts
      where user_id = v_user and attempted_at > now() - interval '1 hour') >= 8 then
    return jsonb_build_object('ok', false, 'error', 'too_many_attempts');
  end if;
  insert into private.followup_redeem_attempts (user_id) values (v_user);

  if coalesce(trim(p_code), '') <> '' then
    select * into v_code from private.followup_access_codes
    where active and code_hash = encode(sha256(convert_to(upper(trim(p_code)), 'UTF8')), 'hex');
    if v_code.id is null then
      return jsonb_build_object('ok', false, 'error', 'invalid_code');
    end if;
  else
    select lower(email) into v_email from auth.users where id = v_user;
    select * into v_purchase from private.followup_purchases
    where lower(email) = v_email and status = 'paid' and redeemed_by is null
    order by created_at limit 1 for update;
    if v_purchase.order_id is null then
      return jsonb_build_object('ok', false, 'error', 'no_purchase');
    end if;
  end if;

  v_slug := 'fc-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  insert into public.tenants (slug, name, status, plan_code, kind, created_by)
  values (v_slug, v_name, 'active', 'followup_corretor', 'solo', v_user) returning id into v_id;
  insert into public.tenant_settings (tenant_id, display_name, whatsapp, city)
  values (v_id, v_name, v_phone, v_city);
  insert into public.subscriptions (tenant_id, plan_code, status, monthly_amount, setup_amount, started_at, provider, provider_ref, notes)
  values (v_id, 'followup_corretor', 'active', 0, coalesce(v_purchase.amount, 97), now(), 'cakto', v_purchase.order_id,
          case when v_purchase.order_id is not null then 'Pagamento único, liberado pela compra na Cakto'
               else 'Pagamento único, liberado por código de acesso' end);
  insert into public.tenant_members (tenant_id, user_id, role) values (v_id, v_user, 'owner');
  insert into public.brokers (tenant_id, user_id, name, whatsapp, city, profile_slug, public_profile, professional_title)
  values (v_id, v_user, v_name, v_phone, v_city, null, false, 'Corretor de imóveis');
  insert into public.tenant_onboarding (tenant_id, segment, goal, requested_plan)
  values (v_id, 'corretor', 'organizar_leads', 'followup_corretor');
  insert into public.platform_audit_log (tenant_id, action, detail)
  values (v_id, 'account_created', jsonb_build_object('plan', 'followup_corretor',
          'via', case when v_purchase.order_id is not null then 'purchase' else 'access_code' end,
          'order', v_purchase.order_id, 'code', v_code.label));
  if v_purchase.order_id is not null then
    update private.followup_purchases set redeemed_by = v_user, redeemed_at = now(), tenant_id = v_id, updated_at = now()
    where order_id = v_purchase.order_id;
  else
    update private.followup_access_codes set redeemed_count = redeemed_count + 1 where id = v_code.id;
  end if;
  return jsonb_build_object('ok', true, 'tenant_id', v_id);
end $$;
revoke execute on function public.create_followup_account(text, text, text, text) from public, anon;
grant execute on function public.create_followup_account(text, text, text, text) to authenticated;
