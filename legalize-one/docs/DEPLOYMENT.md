# Publicação (deploy)

## Ambientes

| Ambiente | Onde | Banco |
| --- | --- | --- |
| Produção | `impulsigo.vercel.app` (branch `claude/relaxed-bardeen-opdjf2`) | Supabase produção, migration 0012 |
| Preview | `legalize-one-git-<branch>-plano-up.vercel.app` (protegido pela Vercel) | **Mesmo Supabase de produção** |
| Local | `npm run dev` / `npm run build` + `node /home/claude/qa/serve.mjs` | Demonstração (`/demonstracao`) ou `.env` |

Atenção: o preview usa o banco de produção. Com o banco ainda na 0012, as telas novas ficam escondidas
(detecção `hasCorretorSchema`/`hasSaasSchema`); por isso o preview mostra o CRM novo de verdade só no
modo demonstração. **Não enviar formulários de teste pelo preview** (cairiam na produção).

## Procedimento seguro para publicar a versão comercial (precisa da sua autorização)

1. **Contratar Supabase Pro** (backups) e confirmar o plano da Vercel.
2. **Backup:** Supabase → Database → Backups (Pro) ou `pg_dump` com a senha do banco.
   Guardar também a versão atual: `git tag producao-antes-crm <sha atual de produção>`.
3. **Aplicar migrations em ordem**, uma por vez, conferindo erro a erro:
   `0013_crm_stages.sql` → `0014_corretor_fase01.sql` → `0015_planos_comerciais.sql` → `0016_videos_imoveis.sql`
   → `0017_tabela_comercial_2026.sql` → `0018_crm_saas.sql`.
   Todas são só de acréscimo; o código em produção hoje continua funcionando com o banco novo.
4. Conferir: avisos do Supabase (segurança e desempenho), contagem de contas/contatos/imóveis igual à de antes.
5. **Publicar o front-end:** promover o deployment de preview aprovado (ou merge na branch de produção).
6. Configurar Auth: URLs de redirecionamento (`https://impulsigo.vercel.app/dashboard`, `/redefinir-senha`),
   SMTP próprio, proteção contra senhas vazadas.
7. Teste de fumaça em produção com uma conta interna: cadastro → onboarding → ativação na Central → contato → funil.

## Reversão

- Front-end: promover de volta o deployment anterior na Vercel (instantâneo).
- Banco: `supabase/rollback/0018_crm_saas_down.sql`, depois `0017`, `0016`, `0015` (nenhum apaga dados).
  0013/0014 só acrescentam e não precisam ser revertidas para o código antigo funcionar.

## Comandos

```bash
npm ci
npm run lint && npx tsc --noEmit -p tsconfig.app.json
npm test           # Vitest
npm run test:db    # Postgres real (PGlite) com todas as migrations
npm run build      # gera dist/ (app + páginas comerciais)
```

Commits: `git -c user.name="Claude" -c user.email="noreply@anthropic.com" commit …`;
push: `git -c push.negotiate=true push origin <branch>`; preview pela Vercel (gitSource da branch).

## Unificação do impulsigo.vercel.app (decidido em 02/12/2026, executar só na publicação)

Hoje existem dois projetos na Vercel (time `plano-up`):

| Projeto | O que serve | Situação |
| --- | --- | --- |
| `legalize-one` (prj_RkE5dTTvYaKpLHtnzy1XglGNAFXK) | código do GitHub `PlanoUP/PlanoUP`: Impulsigo + site da Legalize | ligado ao Git |
| `impulsigo` (prj_Ow28klnadCT8IDWXAF6QOhNd36qa) | `impulsigo.vercel.app` | cópia manual de 05/10/2026, sem Git, preços antigos |

Decisão do Diogo: ficar com **um projeto só**. No dia da publicação, com aprovação:

1. Publicar o projeto principal e conferir `/inicio`, `/corretores` e `/demonstracao`.
2. Remover o domínio `impulsigo.vercel.app` do projeto `impulsigo` e adicioná-lo ao projeto principal
   (o `vercel.json` já redireciona a raiz desse domínio para `/inicio`).
3. Renomear o projeto principal para `impulsigo-plataforma`. Os domínios `legalize-one.vercel.app` e
   `legalize-one-homologacao.vercel.app` continuam funcionando, porque estão cadastrados no projeto.
   O endereço automático `legalize-one-plano-up.vercel.app` muda de nome; ele está em `tenant_domains`
   apenas como secundário.
4. Cadastrar `impulsigo.vercel.app` nas URLs permitidas do Supabase Auth (login, cadastro e recuperação de senha).
5. Manter o projeto `impulsigo` antigo por alguns dias como cópia de segurança e só depois arquivá-lo.

Reversão: devolver o domínio ao projeto `impulsigo`, que segue intacto.

## Publicação de 02/12/2026 (executada com autorização do Diogo)

- Cópia de segurança: schema `backup_20261202` no próprio banco (17 tabelas, contagens conferidas), sem acesso pela API.
- Migrations 0013 → 0018 aplicadas uma a uma; o banco ficou idêntico ao do repositório (colunas, funções, políticas e restrições comparadas por hash).
- Produção: `dpl_H1m7ryFScWQUzUbj7ADckr1ykvQq` (commit 896843d). Versão anterior para reverter: `dpl_CeDc7B8K2ThYATXXdP2n7mEmQrUr`.
- Projeto renomeado para `impulsigo-plataforma` (mesmo ID `prj_RkE5dTTvYaKpLHtnzy1XglGNAFXK`).
- `impulsigo.vercel.app` aponta para a produção nova (alias). **Pendente (Diogo, no painel da Vercel):** remover o domínio
  do projeto antigo `impulsigo` e adicioná-lo ao `impulsigo-plataforma`. Até lá, cada nova publicação precisa reapontar o alias.
- Pendente (Diogo, no Supabase → Authentication → URL Configuration): incluir `https://impulsigo.vercel.app/**` nas URLs de redirecionamento.
  _(Feito em 02/12: Site URL `https://impulsigo.vercel.app`; redirecionamentos `https://impulsigo.vercel.app/**` e `https://legalize-one.vercel.app/**`.)_

## Estado em 14/12/2026 e próximos passos para cobrar

- Produção = `dpl_4EemGW2fDNngyrrA5NtxfBWa7gy9` (commit `dcd8364`), a mesma ponta da branch até esta data.
  O que veio depois (notify-lead, Fundadores, textos, domínio próprio, 0019) está commitado e **ainda não publicado**.
- `impulsigo.vercel.app` → alias para o `impulsigo-plataforma`, mas o **domínio** continua cadastrado no projeto antigo
  `impulsigo` (sem Git, sem deploy desde 05/10). Nada o move sozinho, mas a cada nova publicação o alias precisa ser reapontado.
- Build local: OK, em cerca de 50 s. O modelo 3D (25 MB, em `public/models`) entra no `dist` de propósito. A pasta
  `auditoria-impulsigo/` (47 MB, 206 arquivos) está no Git, mas **fora** do caminho do build (o Vite só copia `public/`),
  e não atrapalha. Se um dia o clone pesar, a correção mínima é um `.vercelignore` com `auditoria-impulsigo/`, sem apagar nada.
- Supabase Auth: confirmação de e-mail **desligada** desde 02/12, porque o SMTP padrão não entrega para clientes.

### A. Vercel — trazer `impulsigo.vercel.app` para o projeto oficial (5 cliques, ~2 min)

1. vercel.com → time **plano-up** → projeto **impulsigo** (o antigo) → **Settings** → **Domains**.
2. Na linha `impulsigo.vercel.app` → menu **⋯** → **Remove** → confirmar.
3. Voltar → projeto **impulsigo-plataforma** → **Settings** → **Domains** → **Add Domain**.
4. Digitar `impulsigo.vercel.app` → **Add** → escolher **Connect to an environment: Production** → **Save**.
5. Abrir https://impulsigo.vercel.app/inicio e conferir. (Faça 2 e 4 em seguida: entre um e outro o endereço fica livre.)
6. Não apague o projeto `impulsigo` antigo agora; arquive depois de alguns dias.

### B. Domínio próprio `impulsigo.com.br` (ainda **não registrado** em 14/12)

1. registro.br → registrar `impulsigo.com.br` (CPF/CNPJ, cerca de R$ 40/ano).
2. Vercel → **impulsigo-plataforma** → Settings → Domains → **Add** `impulsigo.com.br` (Production) e depois
   `www.impulsigo.com.br` → escolher **Redirect to impulsigo.com.br**.
3. A Vercel mostra os registros DNS. No registro.br → **DNS** → editar zona:
   `A` em `@` → `76.76.21.21`; `CNAME` em `www` → `cname.vercel-dns.com` (use os valores que a Vercel mostrar, se forem outros).
4. O código já reconhece `impulsigo.com.br` e `www` (marca, ícone, `/` → `/inicio`, `/imobiliarias`).

### C. Supabase Auth — URLs (Authentication → URL Configuration)

- **Site URL:** `https://impulsigo.com.br` (quando o domínio estiver no ar; até lá, `https://impulsigo.vercel.app`).
- **Redirect URLs** (manter as atuais e adicionar):
  - `https://impulsigo.vercel.app/**`
  - `https://legalize-one.vercel.app/**`
  - `https://impulsigo.com.br/**`
  - `https://www.impulsigo.com.br/**`
- O código pede `origem/dashboard` (cadastro) e `origem/redefinir-senha` (recuperação), com a origem da página
  aberta. Os curingas `/**` cobrem os dois.

### D. Resend — e-mail com domínio próprio (depende do B)

1. resend.com → **Domains** → **Add Domain** → `impulsigo.com.br` → região **São Paulo (sa-east-1)**.
2. Copiar os registros que o Resend mostrar para a zona DNS do registro.br. Normalmente são: `MX` em `send`,
   `TXT` (SPF) em `send` e `TXT` (DKIM) em `resend._domainkey`; opcional `TXT` em `_dmarc` com `v=DMARC1; p=none;`.
   Clicar em **Verify** até ficar **Verified**.
3. resend.com → **API Keys** → **Create API Key** → permissão **Sending access**, domínio `impulsigo.com.br`.
   Guarde a chave: ela aparece uma vez só. Não cole a chave em código nem em chat.
4. Supabase → **Edge Functions** → **Secrets** (a chave só nos campos do painel):
   - `RESEND_API_KEY` = a chave nova (substitui a antiga);
   - `RESEND_FROM` = `Impulsigo <avisos@impulsigo.com.br>`;
   - `PANEL_URL` = `https://impulsigo.com.br`;
   - apagar `RESEND_TEST_TO`, que não é mais usado.
5. Publicar a função `notify-lead` nova (versão deste repositório).

### E. Supabase Auth — SMTP próprio (recuperação de senha para clientes; depende do D)

1. Supabase → **Authentication** → **Emails** → **SMTP Settings** → **Enable Custom SMTP**:
   host `smtp.resend.com`, porta `465`, usuário `resend`, senha = uma chave do Resend (pode ser a do D3),
   remetente `nao-responda@impulsigo.com.br`, nome `Impulsigo` → **Save**.
2. **Authentication** → **Rate Limits** → ajustar "emails sent per hour" (com SMTP próprio, o padrão é 30).
3. **Authentication** → **Sign In / Providers** → religar **Confirm email** → **Save**.
4. Testar: "Esqueci minha senha" com um e-mail que **não** seja da equipe do Supabase.

### F. Migration 0019 (precisa de autorização)

`supabase/migrations/0019_fecha_cadastro_legado.sql`: tira a permissão de usuários logados de criar
imobiliária ativa pela função legada. Só `revoke`; reversão em `supabase/rollback/0019_..._down.sql`.

## Publicação de 14/12/2026 (autorizada pelo Diogo: "Pode subir, publicar")

- Migration **0019** aplicada no banco de produção. Conferido depois: `create_tenant_with_owner` não é mais executável
  por `anon` nem por `authenticated`; o cadastro normal (`create_account`) continua liberado; 5 contas, nenhuma alterada.
- Produção: `dpl_3GrNa3EgyS4Qys8UJJjjBJDr57N1` (commit `de4cd1e`), com o alias `impulsigo.vercel.app` reapontado.
  Para reverter o site: reapontar o alias para `dpl_4EemGW2fDNngyrrA5NtxfBWa7gy9`. Para reverter o banco: `supabase/rollback/0019_fecha_cadastro_legado_down.sql`.
- A função `notify-lead` **não** foi republicada; fica para quando o Resend tiver domínio verificado (seções D e E).

## Publicação de 14/12/2026, tarde — "Ver site" de conta de corretor (autorizada pelo Diogo: "Levar ao ar")

- Migration **0020** aplicada no banco de produção (`platform_list_tenants` devolve `profileSlug`; só acrescenta um campo).
  O texto do commit `512b465` cita "0019" por engano: o arquivo é `0020_platform_profile_slug.sql`.
- Produção: `dpl_4ne99GCUUjEHXDabZrgN78oxmbod` (commit `512b465`), com o alias `impulsigo.vercel.app` reapontado.
  Para reverter o site: reapontar o alias para `dpl_3GrNa3EgyS4Qys8UJJjjBJDr57N1`. Para reverter o banco:
  `supabase/rollback/0020_platform_profile_slug_down.sql`.

### 14/12/2026 15:35 — Site exclusivo da Legalize ligado ao painel
- Impulsigo publicado em produção: `dpl_7XbE1hkHhy5QkAZ476xaAmFXt3yQ` (commit fda7251, inclui b596ff7). Alias `impulsigo.vercel.app` reatribuído (antes `dpl_4ne99GCU…`, disponível para rollback).
- Broker Legalize (`legalize-solucoes-imobiliaria`): `social_links.site = https://legalize-imoveis.vercel.app` (antes `{}`). Para desfazer, apagar o campo Site em Meu site.
- Site da Legalize em produção: `dpl_CCnyMh9rR6cp3cM5eQR2FttkfUuH` (capa em vídeo, nova paleta, retrato do CEO).
- 15:45 — Central: "Ver site" de corretor com campo Site preenchido abre o site exclusivo. Produção `dpl_9bZ9kiazhXVphThXHpb8PnzToaE7` (commit 095a4c5); alias `impulsigo.vercel.app` reatribuído (antes `dpl_7XbE1hkH…`).
