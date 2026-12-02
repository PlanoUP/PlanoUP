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
