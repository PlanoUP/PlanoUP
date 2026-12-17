-- =====================================================================================
-- Follow-up do Corretor: plano Pro (R$ 197) ao lado do Essencial (R$ 97) e upgrade (R$ 100).
--
-- Requer 0021 e 0022. Só acréscimos e troca de funções do próprio Follow-up; planos e dados do
-- Impulsigo não mudam. Reversão: supabase/rollback/0023_followup_pro_down.sql
--
-- 1. Plano followup_pro: tudo do Essencial + site público do corretor (o mesmo site do Impulsigo).
-- 2. Compra e código já marcam o plano (Essencial, Pro ou Upgrade).
-- 3. Upgrade Essencial → Pro sem perder dados: automático quando a compra do upgrade chega com o
--    e-mail da conta; ou pelo botão "Já paguei o upgrade" no app.
-- 4. Reembolso do upgrade volta para o Essencial (tira o site do ar); reembolso da compra suspende.
-- 5. Contato que chega pelo site com imóvel já entra ligado àquele imóvel.
-- =====================================================================================

-- 1. Plano Pro ------------------------------------------------------------------------
insert into public.plans (code, name, public_name, audience, position, setup_fee, monthly_fee, highlights, limits, features, active)
values (
  'followup_pro', 'Follow-up do Corretor Pro', 'FOLLOW-UP DO CORRETOR PRO', 'solo', 31, 197, 0,
  array['Tudo do Essencial', 'Site do corretor com os imóveis', 'Contatos do site direto no funil', 'Scripts de captação e reativação'],
  '{"max_properties": 100, "max_users": 1, "max_brokers": 1, "max_photos_per_property": 15, "max_videos_per_property": 0,
    "ai_conversations_per_month": 0}',
  '{"model3d": false, "virtual_tour": false, "analytics_advanced": false, "reports": false, "premium_listings": false,
    "custom_domain": false, "qr_codes": false, "property_videos": false, "business_card": false, "support": "priority",
    "crm": true, "public_site": true, "whatsapp_api": false, "ai_agents": false}',
  false
)
on conflict (code) do nothing;

-- 2. Plano na compra e no código -----------------------------------------------------
alter table private.followup_purchases add column if not exists plan_code text not null default 'followup_corretor'
  check (plan_code in ('followup_corretor', 'followup_pro', 'followup_upgrade'));
alter table private.followup_access_codes add column if not exists max_uses integer not null default 1 check (max_uses between 1 and 50);
-- Códigos que já existirem continuam com o uso que tinham (nenhum é criado por esta migration).
alter table private.followup_access_codes add column if not exists plan_code text not null default 'followup_corretor'
  check (plan_code in ('followup_corretor', 'followup_pro'));

-- Troca de plano de uma conta do Follow-up (só funções do servidor chamam).
-- Pro: imóveis disponíveis e reservados vão para o site. Essencial: site sai do ar, nada é apagado.
create or replace function private.followup_set_plan(p_tenant_id uuid, p_plan text, p_reason text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_plan not in ('followup_corretor', 'followup_pro') then
    raise exception 'invalid plan' using errcode = '22023';
  end if;
  update public.tenants set plan_code = p_plan where id = p_tenant_id and plan_code in ('followup_corretor', 'followup_pro');
  if not found then
    return;
  end if;
  update public.subscriptions set plan_code = p_plan, updated_at = now() where tenant_id = p_tenant_id;
  if p_plan = 'followup_pro' then
    update public.properties set status = 'published' where tenant_id = p_tenant_id and status = 'draft';
    update public.brokers set public_profile = true where tenant_id = p_tenant_id and profile_slug is not null and active;
  else
    update public.brokers set public_profile = false where tenant_id = p_tenant_id;
    update public.properties set status = 'draft' where tenant_id = p_tenant_id and status = 'published';
  end if;
  insert into public.platform_audit_log (tenant_id, action, detail)
  values (p_tenant_id, 'followup_plan_changed', jsonb_build_object('plan', p_plan, 'reason', p_reason));
end $$;
revoke execute on function private.followup_set_plan(uuid, text, text) from public, anon, authenticated;

-- Endereço do site (a partir do nome, único, fora da lista de reservados).
create or replace function private.followup_profile_slug(p_name text)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_base text;
  v_slug text;
begin
  v_base := lower(translate(coalesce(p_name, ''), 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑáàâãäéèêëíìîïóòôõöúùûüçñ',
                                                 'AAAAAEEEEIIIIOOOOOUUUUCNaaaaaeeeeiiiiooooouuuucn'));
  v_base := trim(both '-' from regexp_replace(v_base, '[^a-z0-9]+', '-', 'g'));
  v_base := left(v_base, 36);
  v_base := trim(both '-' from v_base);
  if char_length(v_base) < 3 then
    v_base := 'corretor';
  end if;
  v_slug := v_base;
  while private.is_reserved_slug(v_slug) or exists (select 1 from public.brokers where profile_slug = v_slug) loop
    v_slug := v_base || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 4);
  end loop;
  return v_slug;
end $$;
revoke execute on function private.followup_profile_slug(text) from public, anon, authenticated;

-- 3/4. Registro da compra com plano ---------------------------------------------------
drop function if exists public.followup_record_purchase(text, text, text, text, text, text, numeric, text, text);
create or replace function public.followup_record_purchase(
  p_order_id text,
  p_event text,
  p_email text,
  p_plan text,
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
  v_tenant uuid;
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
  if p_plan not in ('followup_corretor', 'followup_pro', 'followup_upgrade') then
    raise exception 'invalid plan' using errcode = '22023';
  end if;

  insert into private.followup_purchases (order_id, ref_id, email, name, phone, product_id, amount, payment_method, status, plan_code)
  values (trim(p_order_id), nullif(trim(p_ref_id), ''), lower(trim(p_email)), left(nullif(trim(p_name), ''), 160),
          left(nullif(regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g'), ''), 20), nullif(trim(p_product_id), ''),
          p_amount, left(nullif(trim(p_payment_method), ''), 30), v_status, p_plan)
  on conflict (order_id) do update set
    status = case when private.followup_purchases.status = 'paid' then excluded.status else private.followup_purchases.status end,
    updated_at = now()
  returning * into v_row;

  if v_row.plan_code = 'followup_upgrade' then
    if v_row.status = 'paid' and v_row.tenant_id is null then
      -- Conta do Essencial com o mesmo e-mail: sobe para o Pro na hora.
      select m.tenant_id into v_tenant
      from auth.users u
      join public.tenant_members m on m.user_id = u.id and m.role = 'owner'
      join public.tenants t on t.id = m.tenant_id and t.plan_code = 'followup_corretor' and t.status = 'active'
      where lower(u.email) = v_row.email
      limit 1;
      if v_tenant is not null then
        perform private.followup_set_plan(v_tenant, 'followup_pro', 'upgrade:' || v_row.order_id);
        update private.followup_purchases set tenant_id = v_tenant, redeemed_at = now(), updated_at = now()
        where order_id = v_row.order_id;
      end if;
    elsif v_row.status <> 'paid' and v_row.tenant_id is not null then
      perform private.followup_set_plan(v_row.tenant_id, 'followup_corretor', 'upgrade_' || v_row.status || ':' || v_row.order_id);
    end if;
  elsif v_row.status <> 'paid' and v_row.tenant_id is not null then
    update public.tenants set status = 'suspended' where id = v_row.tenant_id and status = 'active';
    insert into public.platform_audit_log (tenant_id, action, detail)
    values (v_row.tenant_id, 'followup_access_suspended', jsonb_build_object('order', v_row.order_id, 'reason', v_row.status));
  end if;
  return v_row.status;
end $$;
revoke execute on function public.followup_record_purchase(text, text, text, text, text, text, text, numeric, text, text) from public, anon, authenticated;
grant execute on function public.followup_record_purchase(text, text, text, text, text, text, text, numeric, text, text) to service_role;

-- Botão "Já paguei o upgrade": compra de upgrade aprovada no e-mail da conta.
create or replace function public.followup_claim_upgrade()
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_tenant uuid;
  v_order text;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  select m.tenant_id into v_tenant
  from public.tenant_members m join public.tenants t on t.id = m.tenant_id
  where m.user_id = v_user and m.role = 'owner' and t.plan_code in ('followup_corretor', 'followup_pro') and t.status = 'active'
  limit 1;
  if v_tenant is null then
    return jsonb_build_object('ok', false, 'error', 'no_account');
  end if;
  if (select plan_code from public.tenants where id = v_tenant) = 'followup_pro' then
    return jsonb_build_object('ok', true, 'plan', 'followup_pro');
  end if;
  select lower(email) into v_email from auth.users where id = v_user;
  select order_id into v_order from private.followup_purchases
  where lower(email) = v_email and plan_code = 'followup_upgrade' and status = 'paid' and tenant_id is null
  order by created_at limit 1 for update;
  if v_order is null then
    return jsonb_build_object('ok', false, 'error', 'no_purchase');
  end if;
  perform private.followup_set_plan(v_tenant, 'followup_pro', 'upgrade:' || v_order);
  update private.followup_purchases set tenant_id = v_tenant, redeemed_by = v_user, redeemed_at = now(), updated_at = now()
  where order_id = v_order;
  return jsonb_build_object('ok', true, 'plan', 'followup_pro');
end $$;
revoke execute on function public.followup_claim_upgrade() from public, anon;
grant execute on function public.followup_claim_upgrade() to authenticated;

-- Criação da conta: o plano vem da compra (ou do código). Pro já nasce com endereço de site.
drop function if exists public.create_followup_account(text, text, text, text);
create or replace function public.create_followup_account(
  p_code text,
  p_name text,
  p_whatsapp text default null,
  p_city text default null,
  p_purchase_email text default null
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
  v_plan text;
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

  if coalesce(trim(p_code), '') <> '' and nullif(trim(p_purchase_email), '') is not null then
    -- Comprou com outro e-mail: número do pedido da Cakto + e-mail da compra, os dois precisam bater.
    select * into v_purchase from private.followup_purchases
    where status = 'paid' and redeemed_by is null and tenant_id is null
      and plan_code in ('followup_corretor', 'followup_pro')
      and lower(email) = lower(trim(p_purchase_email))
      and (lower(order_id) = lower(trim(p_code)) or lower(ref_id) = lower(trim(p_code)))
    limit 1 for update;
    if v_purchase.order_id is null then
      return jsonb_build_object('ok', false, 'error', 'no_order');
    end if;
    v_plan := v_purchase.plan_code;
  elsif coalesce(trim(p_code), '') <> '' then
    -- Código manual do suporte: de uso único (ou do número de usos definido), nunca compartilhado.
    select * into v_code from private.followup_access_codes
    where active and redeemed_count < max_uses
      and code_hash = encode(sha256(convert_to(upper(trim(p_code)), 'UTF8')), 'hex')
    for update;
    if v_code.id is null then
      return jsonb_build_object('ok', false, 'error', 'invalid_code');
    end if;
    v_plan := v_code.plan_code;
  else
    select lower(email) into v_email from auth.users where id = v_user;
    -- Se houver mais de uma compra no e-mail, a do Pro tem preferência.
    select * into v_purchase from private.followup_purchases
    where lower(email) = v_email and status = 'paid' and redeemed_by is null and tenant_id is null
      and plan_code in ('followup_corretor', 'followup_pro')
    order by (plan_code = 'followup_pro') desc, created_at limit 1 for update;
    if v_purchase.order_id is null then
      return jsonb_build_object('ok', false, 'error', 'no_purchase');
    end if;
    -- O e-mail sozinho não basta (o cadastro não confirma e-mail): o WhatsApp precisa ser o da compra.
    if v_purchase.phone is not null and char_length(v_purchase.phone) >= 8
       and (v_phone is null or right(v_phone, 8) <> right(v_purchase.phone, 8)) then
      return jsonb_build_object('ok', false, 'error', 'phone_mismatch');
    end if;
    v_plan := v_purchase.plan_code;
  end if;

  v_slug := 'fc-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  insert into public.tenants (slug, name, status, plan_code, kind, created_by)
  values (v_slug, v_name, 'active', v_plan, 'solo', v_user) returning id into v_id;
  insert into public.tenant_settings (tenant_id, display_name, whatsapp, city)
  values (v_id, v_name, v_phone, v_city);
  insert into public.subscriptions (tenant_id, plan_code, status, monthly_amount, setup_amount, started_at, provider, provider_ref, notes)
  values (v_id, v_plan, 'active', 0, coalesce(v_purchase.amount, case when v_plan = 'followup_pro' then 197 else 97 end), now(),
          'cakto', v_purchase.order_id,
          case when v_purchase.order_id is not null then 'Pagamento único, liberado pela compra na Cakto'
               else 'Pagamento único, liberado por código de acesso' end);
  insert into public.tenant_members (tenant_id, user_id, role) values (v_id, v_user, 'owner');
  insert into public.brokers (tenant_id, user_id, name, whatsapp, city, profile_slug, public_profile, professional_title)
  values (v_id, v_user, v_name, v_phone, v_city, private.followup_profile_slug(v_name), v_plan = 'followup_pro', 'Corretor de imóveis');
  insert into public.tenant_onboarding (tenant_id, segment, goal, requested_plan)
  values (v_id, 'corretor', 'organizar_leads', v_plan);
  insert into public.platform_audit_log (tenant_id, action, detail)
  values (v_id, 'account_created', jsonb_build_object('plan', v_plan,
          'via', case when v_purchase.order_id is not null then 'purchase' else 'access_code' end,
          'order', v_purchase.order_id, 'code', v_code.label));
  if v_purchase.order_id is not null then
    update private.followup_purchases set redeemed_by = v_user, redeemed_at = now(), tenant_id = v_id, updated_at = now()
    where order_id = v_purchase.order_id;
  else
    update private.followup_access_codes set redeemed_count = redeemed_count + 1 where id = v_code.id;
  end if;
  return jsonb_build_object('ok', true, 'tenant_id', v_id, 'plan', v_plan);
end $$;
revoke execute on function public.create_followup_account(text, text, text, text, text) from public, anon;
grant execute on function public.create_followup_account(text, text, text, text, text) to authenticated;

-- Código manual agora também escolhe o plano.
drop function if exists public.platform_set_followup_code(text, text, boolean);
create or replace function public.platform_set_followup_code(p_code text, p_label text default null, p_active boolean default true,
                                                             p_plan text default 'followup_corretor')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
begin
  perform private.require_platform_admin();
  if char_length(v_code) < 8 or v_code !~ '^[A-Z0-9-]+$' then
    raise exception 'invalid_code' using errcode = '22023';
  end if;
  if p_plan not in ('followup_corretor', 'followup_pro') then
    raise exception 'invalid plan' using errcode = '22023';
  end if;
  insert into private.followup_access_codes (code_hash, label, active, plan_code)
  values (encode(sha256(convert_to(v_code, 'UTF8')), 'hex'), nullif(trim(p_label), ''), p_active, p_plan)
  on conflict (code_hash) do update set active = excluded.active, plan_code = excluded.plan_code,
    label = coalesce(excluded.label, private.followup_access_codes.label);
end $$;
revoke execute on function public.platform_set_followup_code(text, text, boolean, text) from public, anon;
grant execute on function public.platform_set_followup_code(text, text, boolean, text) to authenticated;

-- Gera um código novo, de uso único, para uma venda feita fora da Cakto (ex.: Pix direto).
-- Devolve o código uma única vez; no banco fica só o hash.
create or replace function public.platform_new_followup_code(p_plan text default 'followup_corretor', p_label text default null)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  -- 16 bytes aleatórios do uuid v4 (os bytes 6 e 8 carregam versão/variante e não são usados)
  v_bytes bytea := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
  v_pos constant int[] := array[0, 1, 2, 3, 4, 5, 10, 11];
  v_raw text := '';
  v_code text;
  i int;
begin
  perform private.require_platform_admin();
  if p_plan not in ('followup_corretor', 'followup_pro') then
    raise exception 'invalid plan' using errcode = '22023';
  end if;
  for i in 1..8 loop
    v_raw := v_raw || substr(v_alphabet, (get_byte(v_bytes, v_pos[i]) % 31) + 1, 1);
  end loop;
  v_code := case when p_plan = 'followup_pro' then 'PRO-' else 'ESS-' end || substr(v_raw, 1, 4) || '-' || substr(v_raw, 5, 4);
  insert into private.followup_access_codes (code_hash, label, active, plan_code, max_uses)
  values (encode(sha256(convert_to(v_code, 'UTF8')), 'hex'), nullif(trim(p_label), ''), true, p_plan, 1);
  return v_code;
end $$;
revoke execute on function public.platform_new_followup_code(text, text) from public, anon;
grant execute on function public.platform_new_followup_code(text, text) to authenticated;

-- 5. Contato do site com imóvel → já ligado ao imóvel ---------------------------------
create or replace function public.followup_link_lead_property() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.property_id is not null then
    insert into public.lead_property_interests (tenant_id, lead_id, property_id)
    values (new.tenant_id, new.id, new.property_id)
    on conflict do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.followup_link_lead_property() from public, anon, authenticated;
drop trigger if exists leads_followup_interest on public.leads;
create trigger leads_followup_interest after insert on public.leads
  for each row execute function public.followup_link_lead_property();
