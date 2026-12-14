-- Reversão da 0019: devolve a usuários logados a execução de create_tenant_with_owner (como na 0001).
-- Rodar manualmente no SQL Editor do Supabase só se for preciso desfazer a 0019.
grant execute on function public.create_tenant_with_owner(text, text) to authenticated;
