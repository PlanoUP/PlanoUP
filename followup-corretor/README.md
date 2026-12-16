# Follow-up do Corretor

App separado para corretor autônomo (R$ 97, pagamento único). Usa o **mesmo banco do Impulsigo** (Supabase,
mesmas regras de acesso por conta) com um plano próprio, `followup_corretor`, que não tem site público.

- `/` página de vendas (checkout Cakto + UTMs + pixel Utmify, configuráveis)
- `/demo` demonstração completa com dados fictícios, em memória (não acessa banco nenhum)
- `/criar-conta` cria a conta com o código de acesso entregue após a compra
- `/entrar`, `/redefinir-senha`
- `/app` sistema: Hoje, Funil, Imóveis, Scripts, Painel, Mais (perfil, exportar, exemplos, instalar)

## Rodar

```bash
npm install
cp .env.example .env.local   # preencha os valores
npm run dev
npm test                     # regras de follow-up, scripts, CSV
```

Banco: migration `legalize-one/supabase/migrations/0021_followup_corretor.sql` (reversão em
`legalize-one/supabase/rollback/0021_followup_corretor_down.sql`), testada em `legalize-one/supabase/tests/followup.test.mjs`
(`npm run test:db` dentro de `legalize-one`).

## O que reaproveita do Impulsigo

- Tabelas e segurança: `tenants`, `tenant_members`, `brokers`, `leads`, `lead_events`, `lead_notes`, `properties`,
  `property_media`, bucket `property-media` e `tenant-assets`, e todas as políticas de RLS (cada conta só vê o que é dela).
- Etapas do funil = etapas do CRM do Impulsigo (`lead_status`); temperatura = campo `interest`; valor = `deal_value`.
- Envio de fotos reduzidas no celular (mesmo formato do painel do Impulsigo).
- Upgrade futuro para o Impulsigo: é a mesma conta; basta trocar o plano na Central.

## Novo no banco (0021)

- Plano `followup_corretor` (inativo para listas: não aparece no cadastro do Impulsigo).
- `leads.next_follow_up_at` (próximo contato).
- `lead_property_interests` (imóveis de interesse do contato).
- `followup_scripts` (biblioteca de scripts da conta).
- `followup_register_outcome` (resultado em um toque: histórico + etapa + próximo contato).
- `create_followup_account` (conta por código de acesso, 8 tentativas por hora) e
  `platform_set_followup_code` (só o admin da plataforma cadastra/desativa códigos; o código fica só como hash).

## Publicar (depois da aprovação)

1. Aplicar a migration 0021 no Supabase.
2. Cadastrar o código de acesso (logado como admin da plataforma, com verificação em duas etapas):
   `select public.platform_set_followup_code('SEU-CODIGO-AQUI', 'Cakto lote 1');`
   Para trocar, cadastre um novo e desative o antigo: `select public.platform_set_followup_code('CODIGO-ANTIGO', null, false);`
3. Vercel (projeto `followup-corretor`, pasta `followup-corretor`): variáveis `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_CHECKOUT_URL` (link da oferta na Cakto) e `VITE_UTMIFY_PIXEL_ID`.
4. Supabase Auth → URL Configuration: adicionar `https://<domínio do app>/redefinir-senha` às Redirect URLs.
5. Cakto: na entrega do produto, enviar o código de acesso e o link `https://<domínio do app>/criar-conta`.
6. Impulsigo: publicar o aviso que manda contas do Follow-up para este app (`VITE_FOLLOWUP_URL` no projeto do Impulsigo,
   se o domínio não for `followup-corretor.vercel.app`).
