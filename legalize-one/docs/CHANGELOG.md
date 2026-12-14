# Histórico de alterações

## 14/12/2026 — Central Impulsigo: "Ver site" de conta de corretor

- O botão "Ver site" (e o link de entrada) de conta de corretor sem domínio abre a página `/corretor/<endereço>`;
  antes usava a pré-visualização `?previa=`, que só existe para imobiliária, e caía no site da Impulsigo.
- Migration 0020: `platform_list_tenants` devolve `profileSlug` nas contas de corretor (só acrescenta um campo).

## 14/12/2026 — Prontidão para o primeiro cliente pagante (commitado, ainda não publicado)

- Aviso de novo lead (`notify-lead`): exige remetente de domínio próprio (`RESEND_FROM`), sem o remetente de teste;
  link do painel cai em impulsigo.vercel.app (antes, legalize-one).
- Oferta Fundadores atualizada: Pro com implantação de R$ 597 + R$ 119,90/mês (continua desligada).
- Página comercial sem o selo "Mais escolhido" e sem "suporte prioritário" (ainda não há SLA definido).
- `impulsigo.com.br` e `www` reconhecidos como endereços da Impulsigo; aba com o título "Impulsigo".
- Migration 0019 (não aplicada): fecha a função legada que criava imobiliária ativa sem pagamento.
- Teste de fumaça em `docs/TESTE-FUMACA-2026-12-14.md`.

## 02/12/2026 — Publicação comercial

- Banco de produção atualizado (0013 a 0018): funil de 8 etapas, agenda, propostas, histórico, planos Start/Pro/360°, CRM Essencial,
  assinaturas, pagamentos e registro administrativo.
- Site publicado; impulsigo.vercel.app passa a mostrar a versão atual.
- Cadastro, recuperação de acesso, termos e privacidade com a marca Impulsigo; login e painel também, no endereço da Impulsigo
  e para contas de corretor/CRM avulso.

## 02/12/2026 — Operação SaaS (P0), branch `claude/impulsigo-comercial-fase2`, preview

- Migration 0018: recursos por plano no banco (`crm`, `public_site`, `whatsapp_api`, `ai_agents`); planos
  CRM Essencial (à venda), Connect e Intelligence (fora da venda); Start sem CRM; CRM sem site não publica.
- Cadastro pelo site (`/cadastro`), recuperação de acesso (`/redefinir-senha`), onboarding com plano, conta
  aguardando ativação, primeiros passos no painel.
- Assinaturas com datas, valores e tolerância; pagamentos registrados; log administrativo; visão executiva
  (MRR, ARR, ticket médio, inadimplência, infraestrutura) na Central Impulsigo.
- CRM Essencial: ficha do negócio (valor, interesse, faixa de investimento, preferências, etiquetas, motivo
  de perda, dias na etapa), follow-up assistido com mensagens sugeridas, agenda e propostas na ficha,
  histórico, importação CSV com duplicados, aviso de duplicidade no cadastro, painel comercial.
- Página comercial: bloco "Só o CRM", FAQ do CRM; termos de uso e política de privacidade (minutas).
- Desempenho: índices e políticas otimizadas.

## 02/12/2026 — Tabela Comercial 2026 (migration 0017)

Start R$ 597 + R$ 59,90; Pro R$ 1.197 + R$ 119,90; 360° R$ 1.797 + R$ 1.197.

## 30/11 a 01/12/2026 — Fases 1 e 2 comerciais (migrations 0015–0016)

Limites de imóveis/fotos, fotos otimizadas, cartão de visita digital, QR por imóvel, vídeos nos anúncios.

Histórico anterior: README.md.
