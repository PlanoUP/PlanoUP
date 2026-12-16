-- Reversão da 0022. Rodar manualmente no SQL Editor do Supabase só se for preciso desfazer a 0022.
-- Volta create_followup_account para a versão só com código (0021) e apaga o registro de compras
-- (as contas já criadas continuam existindo).
drop function if exists public.followup_record_purchase(text, text, text, text, text, text, numeric, text, text);
drop table if exists private.followup_purchases;
-- Depois disso, rode de novo a seção 6 de supabase/migrations/0021_followup_corretor.sql
-- (create or replace function public.create_followup_account ...) para restaurar a versão anterior.
