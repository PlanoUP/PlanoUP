-- Reversão da 0023. Rodar manualmente no SQL Editor do Supabase só se for preciso desfazer a 0023.
-- Antes: mova as contas do plano followup_pro para followup_corretor na Central (o site delas sai do ar).
drop trigger if exists leads_followup_interest on public.leads;
drop function if exists public.followup_link_lead_property();
drop function if exists public.followup_claim_upgrade();
drop function if exists public.platform_new_followup_code(text, text);
drop function if exists public.platform_set_followup_code(text, text, boolean, text);
drop function if exists public.create_followup_account(text, text, text, text, text);
drop function if exists public.followup_record_purchase(text, text, text, text, text, text, text, numeric, text, text);
drop function if exists private.followup_set_plan(uuid, text, text);
drop function if exists private.followup_profile_slug(text);
alter table private.followup_access_codes drop column if exists plan_code;
alter table private.followup_access_codes drop column if exists max_uses;
alter table private.followup_purchases drop column if exists plan_code;
delete from public.plans p where p.code = 'followup_pro'
  and not exists (select 1 from public.tenants t where t.plan_code = p.code)
  and not exists (select 1 from public.subscriptions s where s.plan_code = p.code);
-- Depois, rode de novo, nesta ordem, as funções da 0021 (platform_set_followup_code) e da 0022
-- (followup_record_purchase e create_followup_account) para voltar às versões anteriores.
