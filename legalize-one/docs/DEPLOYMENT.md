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
