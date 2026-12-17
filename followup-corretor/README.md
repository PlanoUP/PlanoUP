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

## Liberação do acesso pela compra (migration 0022 + função `cakto-webhook`)

1. Cakto → webhook com os eventos **Compra aprovada**, **Reembolso** e **Chargeback**, apontando para
   `https://nngmusfeumqwvmcjrgrz.supabase.co/functions/v1/cakto-webhook`.
2. Segredos da função no Supabase: `CAKTO_WEBHOOK_SECRET` (o "secret" do webhook) e os ids dos produtos na Cakto:
   `CAKTO_PRODUCT_ESSENCIAL` (R$ 97), `CAKTO_PRODUCT_PRO` (R$ 197) e `CAKTO_PRODUCT_UPGRADE` (R$ 100).
3. Compra aprovada → o comprador cria a conta em `/criar-conta` com o **mesmo e-mail** da compra e entra na hora.
   Reembolso ou chargeback → a conta daquele pedido fica suspensa.
4. Upgrade (0023): compra do produto de upgrade com o e-mail da conta Essencial → a conta vira Pro na hora
   (ou pelo botão "Já paguei o upgrade" em Meu site). Reembolso do upgrade volta para o Essencial e tira o site do ar.
5. Código manual continua valendo para casos de suporte, agora com plano:
   `select public.platform_set_followup_code('CODIGO', 'rótulo', true, 'followup_pro');`

## Planos

- Essencial (`followup_corretor`, R$ 97): Hoje, funil, imóveis, scripts, painel, planilha, perfil, PWA.
- Pro (`followup_pro`, R$ 197): tudo do Essencial + site público `/c/<endereço>` (mesmas funções públicas do site do
  corretor do Impulsigo), formulário que cria o contato no funil ligado ao imóvel, 12 scripts extras e suporte prioritário.
- Site de exemplo com dados fictícios: `/site-exemplo`. Demonstração do Essencial: `/demo?plano=essencial`.

## Publicar (depois da aprovação)

1. Aplicar as migrations 0021, 0022 e 0023 no Supabase e publicar a função `cakto-webhook` (sem verificação de JWT).
2. Variáveis do projeto na Vercel: ver `.env.example`.
3. Supabase Auth → URL Configuration: adicionar `https://followup-corretor.vercel.app/redefinir-senha` às Redirect URLs.
4. Cakto: página de obrigado apontando para `https://followup-corretor.vercel.app/criar-conta` e texto de entrega
   "Crie sua conta com o e-mail desta compra em https://followup-corretor.vercel.app/criar-conta".
5. Impulsigo: publicar o aviso que manda contas do Follow-up para este app.

Fotos da demonstração: Pexels (licença livre), em `public/exemplos/`.

## Links de pagamento

Cole o link de checkout de cada oferta da Cakto em `src/checkout-links.ts` (Essencial, Pro e Upgrade) e publique,
ou defina `VITE_CHECKOUT_URL_ESSENCIAL`, `VITE_CHECKOUT_URL_PRO` e `VITE_CHECKOUT_URL_UPGRADE` na Vercel.
Só links `https://*.cakto.com.br` são aceitos. Sem link, o botão do plano mostra "Compra abre em breve"
(o WhatsApp nunca é o botão de compra) e o rodapé não cita a Cakto.

Criar conta pelo e-mail da compra exige também o WhatsApp da compra (o cadastro não confirma e-mail).
