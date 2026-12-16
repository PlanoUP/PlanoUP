-- Reversão da 0021 (Follow-up do Corretor). Rodar manualmente no SQL Editor do Supabase só se for
-- preciso desfazer a 0021.
--
-- ATENÇÃO: apaga os scripts e os imóveis de interesse cadastrados pelos corretores do Follow-up e a
-- data de próximo contato dos contatos. As contas criadas com o plano followup_corretor continuam
-- existindo; antes de apagar o plano, mude essas contas para outro plano na Central.
drop function if exists public.platform_set_followup_code(text, text, boolean);
drop function if exists public.create_followup_account(text, text, text, text);
drop function if exists public.followup_register_outcome(uuid, text, timestamptz, text);
drop table if exists private.followup_redeem_attempts;
drop table if exists private.followup_access_codes;
drop table if exists public.followup_scripts;
drop table if exists public.lead_property_interests;
drop index if exists public.leads_tenant_follow_up_idx;
alter table public.leads drop column if exists next_follow_up_at;
delete from public.plans p where p.code = 'followup_corretor'
  and not exists (select 1 from public.tenants t where t.plan_code = p.code)
  and not exists (select 1 from public.subscriptions s where s.plan_code = p.code);
