-- =====================================================================================
-- Impulsigo · Operação SaaS (P0): CRM vendido sozinho, recursos por plano no banco,
-- assinaturas com ativação manual, pagamentos registrados, log administrativo e CRM Essencial.
--
-- Requer 0013–0017 aplicadas antes. Só acréscimos e ajustes compatíveis: nenhuma tabela, coluna
-- ou dado existente é apagado. Idempotente onde o Postgres permite (if not exists / or replace).
-- Reversão: supabase/rollback/0018_crm_saas_down.sql
--
-- 1. Recursos por plano (crm, public_site, whatsapp_api, ai_agents) verificados no BANCO.
--    Chave ausente: CRM e site liberados (planos das imobiliárias continuam iguais); WhatsApp e IA não.
-- 2. Planos de CRM avulso: Essencial (à venda), Connect e Intelligence (propostas, fora da venda).
-- 3. Start sem CRM: sem agenda, propostas nem etapas avançadas do funil (o contato continua chegando).
-- 4. CRM sem site: não publica perfil nem imóveis.
-- 5. Cadastro com plano (create_account): conta nasce "aguardando aprovação"; o admin ativa.
-- 6. Assinaturas: datas, valores, tolerância; pagamentos registrados à mão; visão executiva.
-- 7. CRM Essencial: etiquetas, valor do negócio, interesse, motivo de perda, faixa de investimento,
--    tempo na etapa, registro de acompanhamento (follow-up assistido).
-- 8. Desempenho: índices de chaves estrangeiras e políticas sem reavaliar auth.uid() por linha.
-- =====================================================================================

-- ---------------------------------------------------------------------------
-- 1. Recurso do plano da conta. Sem a chave no plano: CRM e site liberados (planos antigos e das
--    imobiliárias continuam como estão); WhatsApp oficial e IA desligados.
-- ---------------------------------------------------------------------------
create or replace function private.tenant_feature(p_tenant_id uuid, p_feature text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((
    select (p.features ->> p_feature)::boolean
    from public.tenants t join public.plans p on p.code = t.plan_code
    where t.id = p_tenant_id
  ), p_feature in ('crm', 'public_site'))
$$;
revoke execute on function private.tenant_feature(uuid, text) from public, anon;
grant execute on function private.tenant_feature(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Planos (corretor: marca os recursos; CRM avulso: três planos novos)
-- ---------------------------------------------------------------------------
update public.plans set features = features || '{"crm": false, "public_site": true, "whatsapp_api": false, "ai_agents": false}'::jsonb
where code = 'presenca_pro';
update public.plans set features = features || '{"crm": true, "public_site": true, "whatsapp_api": false, "ai_agents": false}'::jsonb
where code in ('corretor_premium', 'corretor_360');

insert into public.plans (code, name, public_name, audience, position, setup_fee, monthly_fee, highlights, limits, features, active)
values
  ('crm_essencial', 'CRM Essencial', 'CRM ESSENCIAL', 'solo', 20, 0, 49.90,
   array['Funil comercial', 'Gestão de clientes', 'Agenda e tarefas', 'Dashboard comercial', 'Follow-up assistido'],
   '{"max_properties": 100, "max_users": 1, "max_brokers": 1, "max_photos_per_property": 10, "max_videos_per_property": 0,
     "ai_conversations_per_month": 0}',
   '{"model3d": false, "virtual_tour": false, "analytics_advanced": true, "reports": false, "premium_listings": false,
     "custom_domain": false, "qr_codes": false, "property_videos": false, "business_card": false, "support": "whatsapp",
     "crm": true, "public_site": false, "whatsapp_api": false, "ai_agents": false}',
   true),
  -- Propostas (valores sujeitos a aprovação): ficam fora da venda até o WhatsApp oficial e a IA existirem.
  ('crm_connect', 'CRM Connect', 'CRM CONNECT', 'solo', 21, 0, 99.90,
   array['Tudo do Essencial', 'WhatsApp oficial integrado', 'Central de atendimento', 'Histórico de conversas'],
   '{"max_properties": 100, "max_users": 1, "max_brokers": 1, "max_photos_per_property": 10, "max_videos_per_property": 0,
     "ai_conversations_per_month": 0}',
   '{"model3d": false, "virtual_tour": false, "analytics_advanced": true, "reports": false, "premium_listings": false,
     "custom_domain": false, "qr_codes": false, "property_videos": false, "business_card": false, "support": "whatsapp",
     "crm": true, "public_site": false, "whatsapp_api": true, "ai_agents": false}',
   false),
  ('crm_intelligence', 'CRM Intelligence', 'CRM INTELLIGENCE', 'solo', 22, 0, 199.90,
   array['Tudo do Connect', 'Agentes de IA', 'Qualificação e recomendação de imóveis', 'Franquia de 300 conversas'],
   '{"max_properties": 100, "max_users": 1, "max_brokers": 1, "max_photos_per_property": 10, "max_videos_per_property": 0,
     "ai_conversations_per_month": 300}',
   '{"model3d": false, "virtual_tour": false, "analytics_advanced": true, "reports": false, "premium_listings": false,
     "custom_domain": false, "qr_codes": false, "property_videos": false, "business_card": false, "support": "whatsapp",
     "crm": true, "public_site": false, "whatsapp_api": true, "ai_agents": true}',
   false)
on conflict (code) do update set
  name = excluded.name, public_name = excluded.public_name, audience = excluded.audience, position = excluded.position,
  setup_fee = excluded.setup_fee, monthly_fee = excluded.monthly_fee, highlights = excluded.highlights,
  limits = excluded.limits, features = excluded.features, active = excluded.active;

-- ---------------------------------------------------------------------------
-- 3. CRM só para quem contratou (agenda, propostas e etapas avançadas do funil)
-- ---------------------------------------------------------------------------
drop policy if exists crm_tasks_plan on public.crm_tasks;
create policy crm_tasks_plan on public.crm_tasks as restrictive for all to authenticated
  using (private.tenant_feature(tenant_id, 'crm') or private.is_platform_admin())
  with check (private.tenant_feature(tenant_id, 'crm') or private.is_platform_admin());

drop policy if exists proposals_plan on public.proposals;
create policy proposals_plan on public.proposals as restrictive for all to authenticated
  using (private.tenant_feature(tenant_id, 'crm') or private.is_platform_admin())
  with check (private.tenant_feature(tenant_id, 'crm') or private.is_platform_admin());

-- ---------------------------------------------------------------------------
-- 7. Contatos: campos do CRM Essencial
-- ---------------------------------------------------------------------------
create or replace function private.valid_tags(p_tags text[]) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(bool_and(char_length(t) between 1 and 30), true) from unnest(p_tags) t
$$;
grant execute on function private.valid_tags(text[]) to anon, authenticated;

alter table public.leads
  add column if not exists tags text[] not null default '{}',
  add column if not exists deal_value numeric(14, 2),
  add column if not exists interest text,
  add column if not exists lost_reason text,
  add column if not exists budget_min numeric(14, 2),
  add column if not exists budget_max numeric(14, 2),
  add column if not exists preferences text,
  add column if not exists stage_changed_at timestamptz,
  add column if not exists last_contact_at timestamptz;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'leads_crm_fields_check') then
    alter table public.leads add constraint leads_crm_fields_check check (
      cardinality(tags) <= 12 and private.valid_tags(tags)
      and (deal_value is null or (deal_value >= 0 and deal_value < 1000000000))
      and (interest is null or interest in ('low', 'medium', 'high'))
      and (lost_reason is null or char_length(lost_reason) <= 200)
      and (budget_min is null or budget_min >= 0)
      and (budget_max is null or budget_max >= 0)
      and (budget_min is null or budget_max is null or budget_min <= budget_max)
      and (preferences is null or char_length(preferences) <= 1000)
    );
  end if;
end $$;

create index if not exists leads_tenant_phone_idx on public.leads (tenant_id, phone) where phone is not null;
create index if not exists leads_tenant_status_idx on public.leads (tenant_id, status);

-- Etapa: data de entrada (tempo na etapa) e regra do plano (sem CRM: só as etapas básicas).
create or replace function public.leads_crm_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    new.stage_changed_at := now();
    if new.status::text not in ('new', 'contacted', 'converted', 'lost')
       and not private.tenant_feature(new.tenant_id, 'crm') and not private.is_platform_admin() then
      raise exception 'plan_feature_unavailable:crm' using errcode = 'P0001';
    end if;
    if new.status::text <> 'lost' then
      new.lost_reason := null;
    end if;
  end if;
  if new.tags is not null then
    new.tags := array(select distinct trim(t) from unnest(new.tags) t where trim(t) <> '');
  end if;
  return new;
end $$;
revoke execute on function public.leads_crm_guard() from public, anon, authenticated;
drop trigger if exists leads_crm_guard on public.leads;
create trigger leads_crm_guard before insert or update on public.leads
  for each row execute function public.leads_crm_guard();

-- Histórico: acompanhamento registrado (follow-up assistido; nada é enviado automaticamente).
alter table public.lead_events drop constraint if exists lead_events_kind_check;
alter table public.lead_events add constraint lead_events_kind_check check (kind in (
  'created', 'status', 'assigned', 'note', 'task_created', 'task_done', 'proposal', 'proposal_status', 'contact'));

create or replace function public.register_lead_contact(p_lead_id uuid, p_channel text, p_note text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_tenant uuid;
  v_status text;
begin
  select tenant_id, status::text into v_tenant, v_status from public.leads where id = p_lead_id;
  if v_tenant is null or not private.can_access_lead(v_tenant, p_lead_id) then
    raise exception 'lead not accessible' using errcode = '42501';
  end if;
  if p_channel not in ('whatsapp', 'call', 'email', 'visit', 'other') then
    raise exception 'invalid channel' using errcode = '22023';
  end if;
  if p_note is not null and char_length(p_note) > 500 then
    raise exception 'note too long' using errcode = '22023';
  end if;
  insert into public.lead_events (tenant_id, lead_id, kind, detail)
  values (v_tenant, p_lead_id, 'contact', jsonb_build_object('channel', p_channel, 'note', nullif(trim(p_note), '')));
  update public.leads set last_contact_at = now(),
    status = case when v_status = 'new' then 'contacted'::public.lead_status else status end
  where id = p_lead_id;
end $$;
revoke execute on function public.register_lead_contact(uuid, text, text) from public, anon;
grant execute on function public.register_lead_contact(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- 4. CRM sem site: não publica perfil nem imóveis
-- ---------------------------------------------------------------------------
create or replace function public.enforce_public_site() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'brokers' then
    if new.public_profile and (tg_op = 'INSERT' or not old.public_profile)
       and not private.tenant_feature(new.tenant_id, 'public_site') then
      raise exception 'plan_feature_unavailable:public_site' using errcode = 'P0001';
    end if;
  elsif new.status::text = 'published' and (tg_op = 'INSERT' or old.status::text <> 'published')
        and not private.tenant_feature(new.tenant_id, 'public_site') then
    raise exception 'plan_feature_unavailable:public_site' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke execute on function public.enforce_public_site() from public, anon, authenticated;
drop trigger if exists brokers_public_site on public.brokers;
create trigger brokers_public_site before insert or update of public_profile on public.brokers
  for each row execute function public.enforce_public_site();
drop trigger if exists properties_public_site on public.properties;
create trigger properties_public_site before insert or update of status on public.properties
  for each row execute function public.enforce_public_site();

-- ---------------------------------------------------------------------------
-- 6. Assinaturas, pagamentos e log administrativo
-- ---------------------------------------------------------------------------
alter table public.subscriptions
  add column if not exists started_at timestamptz,
  add column if not exists current_period_start timestamptz,
  add column if not exists grace_days smallint not null default 5,
  add column if not exists monthly_amount numeric(10, 2),
  add column if not exists setup_amount numeric(10, 2),
  add column if not exists canceled_at timestamptz,
  add column if not exists cancel_reason text,
  add column if not exists notes text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'subscriptions_billing_check') then
    alter table public.subscriptions add constraint subscriptions_billing_check check (
      grace_days between 0 and 60
      and (monthly_amount is null or monthly_amount >= 0)
      and (setup_amount is null or setup_amount >= 0)
      and (cancel_reason is null or char_length(cancel_reason) <= 300)
      and (notes is null or char_length(notes) <= 2000)
    );
  end if;
end $$;
create index if not exists subscriptions_plan_idx on public.subscriptions (plan_code);

create table if not exists public.subscription_payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id) on delete cascade,
  kind text not null check (kind in ('setup', 'monthly', 'addon', 'refund')),
  amount numeric(10, 2) not null check (amount <> 0 and abs(amount) < 1000000),
  paid_at date not null default current_date,
  reference_month date,
  method text check (method in ('pix', 'card', 'boleto', 'transfer', 'cash', 'other')),
  provider text check (char_length(provider) <= 40),
  provider_ref text check (char_length(provider_ref) <= 120),
  notes text check (char_length(notes) <= 500),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists subscription_payments_tenant_idx on public.subscription_payments (tenant_id, paid_at desc);
alter table public.subscription_payments enable row level security;
revoke all on public.subscription_payments from anon, authenticated;
grant select on public.subscription_payments to authenticated;
drop policy if exists subscription_payments_select on public.subscription_payments;
create policy subscription_payments_select on public.subscription_payments for select to authenticated
  using (private.is_tenant_manager(tenant_id) or private.is_platform_admin());
-- Sem políticas de escrita: só as funções da plataforma registram pagamentos (nada é apagado).

create table if not exists public.platform_audit_log (
  id bigint generated always as identity primary key,
  tenant_id uuid references public.tenants (id) on delete set null,
  actor_id uuid references auth.users (id) on delete set null default auth.uid(),
  action text not null check (char_length(action) between 2 and 60),
  detail jsonb not null default '{}'::jsonb check (jsonb_typeof(detail) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists platform_audit_log_tenant_idx on public.platform_audit_log (tenant_id, created_at desc);
alter table public.platform_audit_log enable row level security;
revoke all on public.platform_audit_log from anon, authenticated;
grant select on public.platform_audit_log to authenticated;
drop policy if exists platform_audit_log_select on public.platform_audit_log;
create policy platform_audit_log_select on public.platform_audit_log for select to authenticated
  using (private.is_platform_admin());

-- Mensalidade em atraso: assinatura marcada como atrasada, ou ativa com o período vencido além da tolerância.
create or replace function private.subscription_overdue(p_status text, p_period_end timestamptz, p_grace integer)
returns boolean language sql immutable set search_path = '' as $$
  select p_status = 'past_due'
      or (p_status = 'active' and p_period_end is not null and p_period_end + make_interval(days => p_grace) < now())
$$;
grant execute on function private.subscription_overdue(text, timestamptz, integer) to authenticated;

create or replace function public.platform_set_subscription(
  p_tenant_id uuid,
  p_plan text default null,
  p_status public.subscription_status default null,
  p_period_end timestamptz default null,
  p_monthly numeric default null,
  p_setup numeric default null,
  p_grace smallint default null,
  p_notes text default null,
  p_activate_tenant boolean default false,
  p_cancel_reason text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_old public.subscriptions;
begin
  perform private.require_platform_admin();
  select * into v_old from public.subscriptions where tenant_id = p_tenant_id;
  if not found then
    if not exists (select 1 from public.tenants where id = p_tenant_id) then
      raise exception 'tenant_not_found' using errcode = '22023';
    end if;
    insert into public.subscriptions (tenant_id, plan_code, status)
    select t.id, t.plan_code, 'trialing' from public.tenants t where t.id = p_tenant_id
    returning * into v_old;
  end if;
  if p_plan is not null then
    if not exists (select 1 from public.plans pl where pl.code = p_plan) then
      raise exception 'invalid_plan' using errcode = '22023';
    end if;
    update public.tenants set plan_code = p_plan where id = p_tenant_id;
  end if;
  update public.subscriptions s set
    plan_code = coalesce(p_plan, s.plan_code),
    status = coalesce(p_status, s.status),
    current_period_end = coalesce(p_period_end, s.current_period_end),
    monthly_amount = coalesce(p_monthly, s.monthly_amount),
    setup_amount = coalesce(p_setup, s.setup_amount),
    grace_days = coalesce(p_grace, s.grace_days),
    notes = coalesce(p_notes, s.notes),
    started_at = case when p_status = 'active' and s.started_at is null then now() else s.started_at end,
    canceled_at = case when p_status = 'canceled' then coalesce(s.canceled_at, now())
                       when p_status is not null and p_status <> 'canceled' then null else s.canceled_at end,
    cancel_reason = case when p_status = 'canceled' then coalesce(p_cancel_reason, s.cancel_reason)
                         when p_status is not null and p_status <> 'canceled' then null else s.cancel_reason end
  where s.tenant_id = p_tenant_id;
  if p_activate_tenant then
    update public.tenants set status = 'active' where id = p_tenant_id and status <> 'active';
  end if;
  insert into public.platform_audit_log (tenant_id, action, detail)
  values (p_tenant_id, 'subscription_updated', jsonb_strip_nulls(jsonb_build_object(
    'plan', p_plan, 'status', p_status, 'period_end', p_period_end, 'monthly', p_monthly, 'setup', p_setup,
    'grace', p_grace, 'activate_tenant', case when p_activate_tenant then true end, 'from_status', v_old.status,
    'from_plan', case when p_plan is not null then v_old.plan_code end)));
end $$;

create or replace function public.platform_record_payment(
  p_tenant_id uuid,
  p_kind text,
  p_amount numeric,
  p_paid_at date default current_date,
  p_method text default null,
  p_reference_month date default null,
  p_notes text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_end timestamptz;
begin
  perform private.require_platform_admin();
  if not exists (select 1 from public.tenants where id = p_tenant_id) then
    raise exception 'tenant_not_found' using errcode = '22023';
  end if;
  insert into public.subscription_payments (tenant_id, kind, amount, paid_at, method, reference_month, notes)
  values (p_tenant_id, p_kind, p_amount, coalesce(p_paid_at, current_date), p_method, p_reference_month, nullif(trim(p_notes), ''))
  returning id into v_id;
  -- Mensalidade paga: estende o período em um mês (a partir do fim atual, ou da data do pagamento se já venceu).
  if p_kind = 'monthly' and p_amount > 0 then
    select greatest(coalesce(current_period_end, coalesce(p_paid_at, current_date)::timestamptz),
                    coalesce(p_paid_at, current_date)::timestamptz) into v_end
    from public.subscriptions where tenant_id = p_tenant_id;
    update public.subscriptions set
      current_period_start = coalesce(v_end, now()),
      current_period_end = coalesce(v_end, now()) + interval '1 month',
      status = case when status in ('trialing', 'past_due') then 'active'::public.subscription_status else status end,
      started_at = coalesce(started_at, now())
    where tenant_id = p_tenant_id;
  end if;
  insert into public.platform_audit_log (tenant_id, action, detail)
  values (p_tenant_id, 'payment_recorded', jsonb_build_object('payment_id', v_id, 'kind', p_kind, 'amount', p_amount));
  return v_id;
end $$;

-- Visão executiva (valores do cadastro; não é contabilidade).
create or replace function public.platform_overview() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v jsonb;
begin
  perform private.require_platform_admin();
  with s as (
    select t.id, t.status::text as tstatus, t.plan_code, coalesce(sub.status::text, 'none') as sstatus,
           coalesce(sub.monthly_amount, p.monthly_fee, 0) as mrr, sub.started_at, sub.canceled_at,
           private.subscription_overdue(sub.status::text, sub.current_period_end, coalesce(sub.grace_days, 5)) as overdue
    from public.tenants t
    left join public.subscriptions sub on sub.tenant_id = t.id
    left join public.plans p on p.code = t.plan_code
  ), paying as (
    select * from s where sstatus = 'active' and tstatus = 'active'
  )
  select jsonb_build_object(
    'clients', jsonb_build_object(
      'total', (select count(*) from s),
      'active', (select count(*) from paying),
      'pending', (select count(*) from s where tstatus = 'pending'),
      'trialing', (select count(*) from s where sstatus = 'trialing'),
      'suspended', (select count(*) from s where tstatus = 'suspended'),
      'canceled', (select count(*) from s where sstatus = 'canceled'),
      'overdue', (select count(*) from s where overdue)),
    'mrr', (select coalesce(sum(mrr), 0) from paying),
    'byPlan', coalesce((select jsonb_object_agg(plan_code, n) from (select plan_code, count(*) n from paying group by plan_code) x), '{}'::jsonb),
    'newContracts30d', (select count(*) from s where started_at > now() - interval '30 days'),
    'cancellations30d', (select count(*) from s where canceled_at > now() - interval '30 days'),
    'payments', jsonb_build_object(
      'setupTotal', (select coalesce(sum(amount), 0) from public.subscription_payments where kind = 'setup'),
      'received30d', (select coalesce(sum(amount), 0) from public.subscription_payments where paid_at > current_date - 30),
      'monthly30d', (select coalesce(sum(amount), 0) from public.subscription_payments where kind = 'monthly' and paid_at > current_date - 30)),
    'infra', jsonb_build_object(
      'databaseBytes', pg_database_size(current_database()),
      'storageBytes', (select coalesce(sum((to_jsonb(o) #>> '{metadata,size}')::bigint), 0) from storage.objects o),
      'storageObjects', (select count(*) from storage.objects))
  ) into v;
  return v;
end $$;

create or replace function public.platform_tenant_billing(p_tenant_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_platform_admin();
  return jsonb_build_object(
    'subscription', (select to_jsonb(s) from public.subscriptions s where s.tenant_id = p_tenant_id),
    'payments', coalesce((select jsonb_agg(to_jsonb(p) order by p.paid_at desc, p.created_at desc)
                          from public.subscription_payments p where p.tenant_id = p_tenant_id), '[]'::jsonb),
    'log', coalesce((select jsonb_agg(jsonb_build_object('action', l.action, 'detail', l.detail, 'at', l.created_at) order by l.created_at desc)
                     from (select * from public.platform_audit_log where tenant_id = p_tenant_id order by created_at desc limit 50) l), '[]'::jsonb),
    'onboarding', (select to_jsonb(o) from public.tenant_onboarding o where o.tenant_id = p_tenant_id)
  );
end $$;

-- Lista da plataforma ganha a assinatura (mesma assinatura da função; campos novos no fim).
create or replace function public.platform_list_tenants() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_platform_admin();
  return coalesce((
    select jsonb_agg(row_data order by row_data ->> 'name')
    from (
      select jsonb_build_object(
        'id', t.id,
        'slug', t.slug,
        'name', t.name,
        'status', t.status,
        'plan', t.plan_code,
        'kind', t.kind,
        'createdAt', t.created_at,
        'members', (select count(*) from public.tenant_members m where m.tenant_id = t.id),
        'properties', (select count(*) from public.properties p where p.tenant_id = t.id and p.status <> 'archived'),
        'published', (select count(*) from public.properties p where p.tenant_id = t.id and p.status = 'published'),
        'leads30d', (select count(*) from public.leads l where l.tenant_id = t.id and l.created_at > now() - interval '30 days'),
        'owner', (
          select jsonb_build_object('name', coalesce(pr.full_name, u.email), 'email', u.email)
          from public.tenant_members m
          join auth.users u on u.id = m.user_id
          left join public.profiles pr on pr.id = m.user_id
          where m.tenant_id = t.id and m.role = 'owner'
          order by m.created_at limit 1),
        'domains', coalesce((
          select jsonb_agg(d.hostname order by d.is_primary desc, d.created_at)
          from public.tenant_domains d where d.tenant_id = t.id), '[]'::jsonb),
        'subscription', (
          select jsonb_build_object(
            'status', s.status, 'periodEnd', s.current_period_end, 'monthly', coalesce(s.monthly_amount, pl.monthly_fee),
            'setup', coalesce(s.setup_amount, pl.setup_fee), 'startedAt', s.started_at, 'graceDays', s.grace_days,
            'overdue', private.subscription_overdue(s.status::text, s.current_period_end, s.grace_days::integer))
          from public.subscriptions s left join public.plans pl on pl.code = t.plan_code
          where s.tenant_id = t.id)
      ) as row_data
      from public.tenants t
    ) r
  ), '[]'::jsonb);
end $$;

-- ---------------------------------------------------------------------------
-- 5. Cadastro com plano e onboarding
-- ---------------------------------------------------------------------------
create table if not exists public.tenant_onboarding (
  tenant_id uuid primary key references public.tenants (id) on delete cascade,
  company text check (char_length(company) <= 120),
  segment text not null default 'corretor' check (segment in ('corretor', 'imobiliaria', 'outro')),
  goal text check (goal in ('organizar_leads', 'vender_mais', 'presenca_digital', 'atendimento_whatsapp', 'outro')),
  requested_plan text references public.plans (code),
  checklist_dismissed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.tenant_onboarding enable row level security;
revoke all on public.tenant_onboarding from anon, authenticated;
grant select on public.tenant_onboarding to authenticated;
grant update (company, goal, checklist_dismissed) on public.tenant_onboarding to authenticated;
drop policy if exists tenant_onboarding_select on public.tenant_onboarding;
create policy tenant_onboarding_select on public.tenant_onboarding for select to authenticated
  using (private.is_tenant_member(tenant_id) or private.is_platform_admin());
drop policy if exists tenant_onboarding_update on public.tenant_onboarding;
create policy tenant_onboarding_update on public.tenant_onboarding for update to authenticated
  using (private.is_tenant_manager(tenant_id) or private.is_platform_admin())
  with check (private.is_tenant_manager(tenant_id) or private.is_platform_admin());
drop trigger if exists tenant_onboarding_updated_at on public.tenant_onboarding;
create trigger tenant_onboarding_updated_at before update on public.tenant_onboarding
  for each row execute function public.set_updated_at();
drop trigger if exists tenant_onboarding_tenant_immutable on public.tenant_onboarding;
create trigger tenant_onboarding_tenant_immutable before update on public.tenant_onboarding
  for each row execute function public.prevent_tenant_change();

create or replace function public.create_account(
  p_name text,
  p_slug text,
  p_plan text,
  p_whatsapp text default null,
  p_company text default null,
  p_segment text default 'corretor',
  p_goal text default null,
  p_creci text default null,
  p_accent text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_slug text := lower(trim(p_slug));
  v_name text := trim(p_name);
  v_phone text := nullif(regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g'), '');
  v_plan public.plans;
  v_id uuid;
begin
  if v_user is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  if exists (select 1 from public.tenant_members where user_id = v_user) then
    raise exception 'user already has an account' using errcode = '23505';
  end if;
  select * into v_plan from public.plans where code = p_plan and active and audience = 'solo';
  if not found then
    raise exception 'invalid_plan' using errcode = '22023';
  end if;
  if v_slug is null or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or char_length(v_slug) not between 3 and 48
     or private.is_reserved_slug(v_slug) then
    raise exception 'invalid slug' using errcode = '22023';
  end if;
  if v_name is null or char_length(v_name) not between 2 and 120 then
    raise exception 'invalid name' using errcode = '22023';
  end if;
  if v_phone is not null and v_phone !~ '^[0-9]{10,13}$' then
    raise exception 'invalid whatsapp' using errcode = '22023';
  end if;
  if coalesce(p_segment, 'corretor') not in ('corretor', 'imobiliaria', 'outro') then
    raise exception 'invalid segment' using errcode = '22023';
  end if;
  if exists (select 1 from public.tenants where slug = v_slug)
     or exists (select 1 from public.brokers where profile_slug = v_slug) then
    raise exception 'slug already taken' using errcode = '23505';
  end if;

  insert into public.tenants (slug, name, status, plan_code, kind, created_by)
  values (v_slug, coalesce(nullif(trim(p_company), ''), v_name), 'pending', v_plan.code, 'solo', v_user) returning id into v_id;
  insert into public.tenant_settings (tenant_id, display_name, creci, whatsapp)
  values (v_id, v_name, nullif(trim(p_creci), ''), v_phone);
  insert into public.subscriptions (tenant_id, plan_code, status, monthly_amount, setup_amount)
  values (v_id, v_plan.code, 'trialing', v_plan.monthly_fee, v_plan.setup_fee);
  insert into public.tenant_members (tenant_id, user_id, role) values (v_id, v_user, 'owner');
  insert into public.brokers (tenant_id, user_id, name, creci, whatsapp, profile_slug, public_profile, professional_title, accent_color)
  values (v_id, v_user, v_name, nullif(trim(p_creci), ''), v_phone, v_slug, false,
          case coalesce(p_segment, 'corretor') when 'corretor' then 'Corretor de imóveis' when 'imobiliaria' then 'Imobiliária' else 'Consultor' end,
          case when p_accent in ('navy', 'blue', 'emerald', 'wine', 'graphite', 'gold') then p_accent end);
  insert into public.tenant_onboarding (tenant_id, company, segment, goal, requested_plan)
  values (v_id, nullif(trim(p_company), ''), coalesce(p_segment, 'corretor'), p_goal, v_plan.code);
  insert into public.platform_audit_log (tenant_id, action, detail)
  values (v_id, 'account_created', jsonb_build_object('plan', v_plan.code, 'segment', coalesce(p_segment, 'corretor')));
  return v_id;
end $$;
revoke execute on function public.create_account(text, text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.create_account(text, text, text, text, text, text, text, text, text) to authenticated;

revoke execute on function public.platform_set_subscription(uuid, text, public.subscription_status, timestamptz, numeric, numeric, smallint, text, boolean, text),
  public.platform_record_payment(uuid, text, numeric, date, text, date, text), public.platform_overview(),
  public.platform_tenant_billing(uuid) from public, anon;
grant execute on function public.platform_set_subscription(uuid, text, public.subscription_status, timestamptz, numeric, numeric, smallint, text, boolean, text),
  public.platform_record_payment(uuid, text, numeric, date, text, date, text), public.platform_overview(),
  public.platform_tenant_billing(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Desempenho (avisos do Supabase): índices das chaves estrangeiras mais usadas e
--    políticas que não reavaliam auth.uid() a cada linha. Mesmo significado de antes.
-- ---------------------------------------------------------------------------
create index if not exists leads_tenant_broker_idx on public.leads (tenant_id, broker_id);
create index if not exists leads_tenant_property_idx on public.leads (tenant_id, property_id);
create index if not exists lead_notes_tenant_lead_idx on public.lead_notes (tenant_id, lead_id);
create index if not exists property_media_tenant_property_idx on public.property_media (tenant_id, property_id);
create index if not exists properties_tenant_broker_idx on public.properties (tenant_id, broker_id);
create index if not exists tenants_plan_idx on public.tenants (plan_code);
create index if not exists brokers_user_idx on public.brokers (user_id);
create index if not exists clients_tenant_property_idx on public.clients (tenant_id, property_id);
create index if not exists client_documents_tenant_client_idx on public.client_documents (tenant_id, client_id);
create index if not exists client_events_tenant_client_idx on public.client_events (tenant_id, client_id);

alter policy profiles_update on public.profiles
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
alter policy profiles_select on public.profiles
  using (id = (select auth.uid()) or private.is_platform_admin() or private.shares_tenant(id));
alter policy lead_notes_insert on public.lead_notes
  with check (author_id = (select auth.uid())
              and exists (select 1 from public.leads l where l.id = lead_notes.lead_id and l.tenant_id = lead_notes.tenant_id));
alter policy lead_notes_delete on public.lead_notes
  using ((author_id = (select auth.uid()) and private.mfa_satisfied()) or private.is_tenant_manager(tenant_id));
alter policy brokers_update on public.brokers
  using (private.is_tenant_manager(tenant_id) or (user_id = (select auth.uid()) and private.mfa_satisfied()) or private.is_platform_admin())
  with check (private.is_tenant_manager(tenant_id) or (user_id = (select auth.uid()) and private.mfa_satisfied()) or private.is_platform_admin());
