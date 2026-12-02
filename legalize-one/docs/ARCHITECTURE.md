# Arquitetura

## Visão geral

```
Navegador ──► Vercel (estático + 2 funções em /api) ──► Supabase (Postgres + Auth + Storage + Edge Functions)
```

- **Front-end:** React 19, Vite 8 (rolldown), React Router, TypeScript, Tailwind v4, lucide-react.
- **Dois builds:**
  - `index.html` → app principal: site da imobiliária/corretor, painel (`/dashboard`), login, cadastro, termos.
  - `impulsigo.html` (`vite.impulsigo.config.ts`) → páginas comerciais `/inicio` e `/corretores`. Não carrega módulos do painel.
- **Back-end:** sem servidor próprio. Regras de negócio e permissões ficam no **Postgres** (RLS, gatilhos e funções `SECURITY DEFINER` com `search_path` vazio).
  - Edge Functions: `team` (cria acessos de equipe com a chave de serviço) e `notify-lead` (aviso de contato por e-mail).
  - Vercel: `api/share.js` (pré-visualização de links) e `api/keepalive.js`.
- **Demonstração:** `src/demo/server.ts` emula o Supabase no navegador (dados fictícios em `localStorage`). Não toca na produção.

## Multiempresa (multi-tenant)

- Toda tabela de negócio tem `tenant_id` e RLS. Chaves estrangeiras compostas `(tenant_id, id)` impedem vínculos entre contas.
- Papéis: `owner`, `admin` (gerentes), `broker` (corretor). Admin da plataforma = `profiles.is_platform_admin` **com sessão aal2** (verificação em duas etapas obrigatória).
- `tenants.kind`: `agency` (imobiliária) ou `solo` (corretor autônomo / CRM avulso).
- `tenants.status`: `active`, `pending` (aguardando ativação; site não é público), `suspended` (site fora do ar; dados preservados).

## Planos e recursos (fonte única)

- Banco: tabela `plans` (limites e recursos em JSON). Os gatilhos e as políticas leem daí.
- Painel: `src/lib/entitlements.ts` espelha a tabela (inclui preços). Página comercial: `src/marketing/offer.ts` lê de `entitlements`.
- O teste `src/__tests__/plans.test.ts` falha se banco, painel e página divergirem.
- Recursos verificados no banco (migration 0018) por `private.tenant_feature(tenant, recurso)`:
  - `crm`: agenda, propostas e etapas avançadas do funil (Start não tem).
  - `public_site`: perfil público e imóveis publicados (CRM avulso não tem).
  - `whatsapp_api`, `ai_agents`: reservados para Connect/Intelligence.
  - Chave ausente: `crm` e `public_site` liberados (planos das imobiliárias seguem iguais); WhatsApp e IA desligados.
- No painel, `useFeatures(tenantId)` lê os mesmos recursos (`tenant_entitlements`) para esconder telas; o banco bloqueia de qualquer forma.

## Compatibilidade com bancos antigos

O mesmo código roda antes e depois das migrations:

- `hasCorretorSchema()` (existe `crm_tasks`? migrations 0013/0014);
- `hasSaasSchema()` (existe `leads.stage_changed_at`? migration 0018).

Sem elas, as telas novas somem em vez de quebrar.

## Módulos do painel (src/dashboard, src/pages/dashboard)

| Tela | Rota | Observação |
| --- | --- | --- |
| Visão geral + primeiros passos | `/dashboard` | `FirstSteps` calcula o checklist dos dados reais |
| Contatos (lista/funil) | `/dashboard/contatos` | Kanban com dias na etapa, valor e etiquetas |
| Ficha do contato | `/dashboard/contatos/:id` | Negócio, acompanhamento, agenda, propostas, histórico |
| Importar planilha | `/dashboard/contatos/importar` | CSV; duplicados por telefone/e-mail ficam de fora |
| Painel comercial | `/dashboard/comercial` | Indicadores calculados (`crm.ts`), sem números inventados |
| Agenda | `/dashboard/agenda` | Só planos com CRM |
| Central Impulsigo | `/dashboard/plataforma` | Admin: visão executiva, assinaturas, pagamentos |
| Cadastro / recuperar acesso | `/cadastro`, `/redefinir-senha` | Conta nasce `pending`; onboarding no 1º acesso |

## Testes

- `npm run test:db`: Postgres real (PGlite) com as migrations, papéis e RLS (89 testes).
- `npm test`: Vitest (96 testes), inclui paridade de planos e regras do CRM.
- QA de navegador (Playwright) em `/home/claude/qa` (fora do repositório): `func.py`, `fase2.py`.
