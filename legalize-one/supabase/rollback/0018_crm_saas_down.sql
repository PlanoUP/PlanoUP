-- =====================================================================================
-- Reversão da 0018 (operação SaaS). Desliga regras e funções novas; NÃO apaga tabelas, colunas
-- nem dados (pagamentos, log, campos novos dos contatos e onboarding ficam guardados).
-- Rodar manualmente no SQL Editor do Supabase só se for preciso desfazer a 0018.
-- =====================================================================================
drop policy if exists crm_tasks_plan on public.crm_tasks;
drop policy if exists proposals_plan on public.proposals;
drop trigger if exists leads_crm_guard on public.leads;
drop trigger if exists brokers_public_site on public.brokers;
drop trigger if exists properties_public_site on public.properties;

-- Planos de CRM avulso saem da venda (contas existentes continuam com o plano até o admin mudar).
update public.plans set active = false where code in ('crm_essencial', 'crm_connect', 'crm_intelligence');

-- Funções novas deixam de ser chamáveis pela API.
revoke execute on function public.create_account(text, text, text, text, text, text, text, text, text) from authenticated;
revoke execute on function public.register_lead_contact(uuid, text, text) from authenticated;
revoke execute on function public.platform_set_subscription(uuid, text, public.subscription_status, timestamptz, numeric, numeric, smallint, text, boolean, text),
  public.platform_record_payment(uuid, text, numeric, date, text, date, text), public.platform_overview(),
  public.platform_tenant_billing(uuid) from authenticated;
-- platform_list_tenants continua compatível (só tem campos a mais); índices e políticas otimizadas
-- têm o mesmo significado de antes e podem ficar.
