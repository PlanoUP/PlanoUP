-- =====================================================================================
-- Follow-up do Corretor (app separado, mesmo banco do Impulsigo).
--
-- Só acréscimos: nenhuma tabela, coluna, plano ou dado existente é apagado ou alterado.
-- Reversão: supabase/rollback/0021_followup_corretor_down.sql
--
-- 1. Plano "followup_corretor" (corretor autônomo, R$ 97 pagamento único): CRM sim, site público não.
--    Fica inativo (fora de qualquer lista de planos e do cadastro do Impulsigo).
-- 2. Contato: data do próximo follow-up.
-- 3. Imóveis de interesse do contato (vários por contato, vários por imóvel).
-- 4. Biblioteca de scripts de WhatsApp da conta (editável pelo corretor).
-- 5. Resultado do contato em um toque: histórico + etapa + próximo contato numa transação.
-- 6. Criação da conta por código de acesso (entregue após a compra), com limite de tentativas.
-- =====================================================================================

-- ---------------------------------------------------------------------------
-- 1. Plano
-- ---------------------------------------------------------------------------
insert into public.plans (code, name, public_name, audience, position, setup_fee, monthly_fee, highlights, limits, features, active)
values (
  'followup_corretor', 'Follow-up do Corretor', 'FOLLOW-UP DO CORRETOR', 'solo', 30, 97, 0,
  array['Lista de quem chamar hoje', 'Funil de vendas', 'Cadastro de imóveis', 'Scripts de WhatsApp', 'Exportar planilha'],
  '{"max_properties": 100, "max_users": 1, "max_brokers": 1, "max_photos_per_property": 15, "max_videos_per_property": 0,
    "ai_conversations_per_month": 0}',
  '{"model3d": false, "virtual_tour": false, "analytics_advanced": false, "reports": false, "premium_listings": false,
    "custom_domain": false, "qr_codes": false, "property_videos": false, "business_card": false, "support": "whatsapp",
    "crm": true, "public_site": false, "whatsapp_api": false, "ai_agents": false}',
  false
)
on conflict (code) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Próximo contato
-- ---------------------------------------------------------------------------
alter table public.leads add column if not exists next_follow_up_at timestamptz;
create index if not exists leads_tenant_follow_up_idx on public.leads (tenant_id, next_follow_up_at)
  where next_follow_up_at is not null;

-- ---------------------------------------------------------------------------
-- 3. Imóveis de interesse
-- ---------------------------------------------------------------------------
create table if not exists public.lead_property_interests (
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  lead_id uuid not null,
  property_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (lead_id, property_id),
  foreign key (tenant_id, lead_id) references public.leads (tenant_id, id) on delete cascade,
  foreign key (tenant_id, property_id) references public.properties (tenant_id, id) on delete cascade
);
create index if not exists lead_property_interests_property_idx on public.lead_property_interests (tenant_id, property_id);
alter table public.lead_property_interests enable row level security;
revoke all on public.lead_property_interests from anon, authenticated;
grant select, insert, delete on public.lead_property_interests to authenticated;

drop policy if exists lead_property_interests_select on public.lead_property_interests;
create policy lead_property_interests_select on public.lead_property_interests for select to authenticated
  using (private.can_access_lead(tenant_id, lead_id));
drop policy if exists lead_property_interests_insert on public.lead_property_interests;
create policy lead_property_interests_insert on public.lead_property_interests for insert to authenticated
  with check (private.can_access_lead(tenant_id, lead_id) and private.is_tenant_member(tenant_id));
drop policy if exists lead_property_interests_delete on public.lead_property_interests;
create policy lead_property_interests_delete on public.lead_property_interests for delete to authenticated
  using (private.can_access_lead(tenant_id, lead_id));

-- ---------------------------------------------------------------------------
-- 4. Scripts de WhatsApp
-- ---------------------------------------------------------------------------
create table if not exists public.followup_scripts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  stage text not null check (stage in (
    'first_contact', 'follow_up', 'visit', 'post_visit', 'proposal', 'objection', 'closing', 'reactivation', 'post_sale')),
  title text not null check (char_length(title) between 2 and 80),
  body text not null check (char_length(body) between 2 and 1500),
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists followup_scripts_tenant_idx on public.followup_scripts (tenant_id, stage, position);
drop trigger if exists followup_scripts_updated_at on public.followup_scripts;
create trigger followup_scripts_updated_at before update on public.followup_scripts
  for each row execute function public.set_updated_at();
drop trigger if exists followup_scripts_tenant_immutable on public.followup_scripts;
create trigger followup_scripts_tenant_immutable before update on public.followup_scripts
  for each row execute function public.prevent_tenant_change();
alter table public.followup_scripts enable row level security;
revoke all on public.followup_scripts from anon, authenticated;
grant select, insert, update, delete on public.followup_scripts to authenticated;

drop policy if exists followup_scripts_all on public.followup_scripts;
create policy followup_scripts_all on public.followup_scripts for all to authenticated
  using (private.is_tenant_member(tenant_id))
  with check (private.is_tenant_member(tenant_id));

-- ---------------------------------------------------------------------------
-- 5. Resultado do contato em um toque
-- ---------------------------------------------------------------------------
create or replace function public.followup_register_outcome(
  p_lead_id uuid,
  p_outcome text,
  p_next timestamptz default null,
  p_note text default null
) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_lead public.leads;
  v_status public.lead_status;
  v_next timestamptz;
  v_interest text;
begin
  select * into v_lead from public.leads where id = p_lead_id;
  if v_lead.id is null or not private.can_access_lead(v_lead.tenant_id, p_lead_id) then
    raise exception 'lead not accessible' using errcode = '42501';
  end if;
  if p_outcome not in ('replied', 'no_answer', 'visit', 'cold', 'closed') then
    raise exception 'invalid outcome' using errcode = '22023';
  end if;
  if p_note is not null and char_length(p_note) > 500 then
    raise exception 'note too long' using errcode = '22023';
  end if;
  if p_next is not null and (p_next < now() - interval '1 day' or p_next > now() + interval '2 years') then
    raise exception 'invalid date' using errcode = '22023';
  end if;

  v_status := v_lead.status;
  v_interest := v_lead.interest;
  case p_outcome
    when 'replied' then
      if v_status in ('new', 'lost') then v_status := 'contacted'; end if;
      v_next := coalesce(p_next, now() + interval '2 days');
    when 'no_answer' then
      if v_status = 'new' then v_status := 'contacted'; end if;
      v_next := coalesce(p_next, now() + interval '1 day');
    when 'visit' then
      v_status := 'visit_scheduled';
      v_next := coalesce(p_next, now() + interval '1 day');
    when 'cold' then
      v_status := 'lost';
      v_interest := 'low';
      v_next := coalesce(p_next, now() + interval '30 days');
    when 'closed' then
      v_status := 'converted';
      v_next := null;
  end case;

  insert into public.lead_events (tenant_id, lead_id, kind, detail)
  values (v_lead.tenant_id, p_lead_id, 'contact',
          jsonb_build_object('channel', 'whatsapp', 'outcome', p_outcome, 'note', nullif(trim(p_note), '')));
  update public.leads set
    status = v_status,
    interest = v_interest,
    lost_reason = case when v_status = 'lost' then coalesce(lost_reason, 'Esfriou') else lost_reason end,
    next_follow_up_at = v_next,
    last_contact_at = now()
  where id = p_lead_id;
  return v_next;
end $$;
revoke execute on function public.followup_register_outcome(uuid, text, timestamptz, text) from public, anon;
grant execute on function public.followup_register_outcome(uuid, text, timestamptz, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Conta por código de acesso
-- ---------------------------------------------------------------------------
-- Códigos guardados só como hash (sha256 do código em maiúsculas). Fora da API (schema private).
create table if not exists private.followup_access_codes (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  label text check (char_length(label) <= 60),
  active boolean not null default true,
  redeemed_count integer not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists private.followup_redeem_attempts (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  attempted_at timestamptz not null default now()
);
create index if not exists followup_redeem_attempts_user_idx on private.followup_redeem_attempts (user_id, attempted_at desc);
revoke all on private.followup_access_codes, private.followup_redeem_attempts from public, anon, authenticated;

-- Retorna {ok: true, tenant_id} ou {ok: false, error}. Erros de código não lançam exceção para que
-- a tentativa fique registrada (limite de 8 tentativas por hora por usuário).
create or replace function public.create_followup_account(
  p_code text,
  p_name text,
  p_whatsapp text default null,
  p_city text default null
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_name text := trim(p_name);
  v_phone text := nullif(regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g'), '');
  v_city text := nullif(trim(p_city), '');
  v_code private.followup_access_codes;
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

  select * into v_code from private.followup_access_codes
  where active and code_hash = encode(sha256(convert_to(upper(trim(coalesce(p_code, ''))), 'UTF8')), 'hex');
  if v_code.id is null then
    return jsonb_build_object('ok', false, 'error', 'invalid_code');
  end if;

  v_slug := 'fc-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  insert into public.tenants (slug, name, status, plan_code, kind, created_by)
  values (v_slug, v_name, 'active', 'followup_corretor', 'solo', v_user) returning id into v_id;
  insert into public.tenant_settings (tenant_id, display_name, whatsapp, city)
  values (v_id, v_name, v_phone, v_city);
  insert into public.subscriptions (tenant_id, plan_code, status, monthly_amount, setup_amount, started_at, provider, notes)
  values (v_id, 'followup_corretor', 'active', 0, 97, now(), 'cakto', 'Pagamento único, liberado por código de acesso');
  insert into public.tenant_members (tenant_id, user_id, role) values (v_id, v_user, 'owner');
  insert into public.brokers (tenant_id, user_id, name, whatsapp, city, profile_slug, public_profile, professional_title)
  values (v_id, v_user, v_name, v_phone, v_city, null, false, 'Corretor de imóveis');
  insert into public.tenant_onboarding (tenant_id, segment, goal, requested_plan)
  values (v_id, 'corretor', 'organizar_leads', 'followup_corretor');
  insert into public.platform_audit_log (tenant_id, action, detail)
  values (v_id, 'account_created', jsonb_build_object('plan', 'followup_corretor', 'via', 'access_code', 'code', v_code.label));
  update private.followup_access_codes set redeemed_count = redeemed_count + 1 where id = v_code.id;
  return jsonb_build_object('ok', true, 'tenant_id', v_id);
end $$;
revoke execute on function public.create_followup_account(text, text, text, text) from public, anon;
grant execute on function public.create_followup_account(text, text, text, text) to authenticated;

-- Admin da plataforma cadastra (ou desativa) um código. O código em si nunca fica gravado.
create or replace function public.platform_set_followup_code(p_code text, p_label text default null, p_active boolean default true)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_code text := upper(trim(coalesce(p_code, '')));
begin
  perform private.require_platform_admin();
  if char_length(v_code) < 8 or v_code !~ '^[A-Z0-9-]+$' then
    raise exception 'invalid_code' using errcode = '22023';
  end if;
  insert into private.followup_access_codes (code_hash, label, active)
  values (encode(sha256(convert_to(v_code, 'UTF8')), 'hex'), nullif(trim(p_label), ''), p_active)
  on conflict (code_hash) do update set active = excluded.active, label = coalesce(excluded.label, private.followup_access_codes.label);
end $$;
revoke execute on function public.platform_set_followup_code(text, text, boolean) from public, anon;
grant execute on function public.platform_set_followup_code(text, text, boolean) to authenticated;
