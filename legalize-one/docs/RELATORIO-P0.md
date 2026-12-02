# Relatório de evolução — P0 (primeira venda) · 02/12/2026

Branch `claude/impulsigo-comercial-fase2` · preview Vercel · **nada em produção**.

## 1. O que já existia
Site do corretor e da imobiliária, catálogo com fotos/vídeos/3D, painel com contatos em funil (Kanban), agenda,
resultados do site, clientes/financiamento (imobiliárias), equipe com 2 etapas de verificação, Central da
plataforma (criar contas, aprovar, suspender), cadastro aberto via função (sem tela), demonstração.

## 2. O que foi implementado
- CRM vendido sozinho (CRM Essencial R$ 49,90) com as mesmas autenticação e infraestrutura.
- Recursos por plano verificados no banco: Start sem CRM; CRM avulso sem site público.
- Cadastro pelo site, recuperação de acesso, onboarding (nome, empresa, segmento, WhatsApp, cor, objetivo, plano),
  conta aguardando ativação e checklist de primeiros passos.
- Ficha inteligente: valor do negócio, interesse, faixa de investimento, preferências, etiquetas, motivo de perda,
  tempo na etapa, follow-up assistido (mensagens sugeridas + registro), agenda e propostas do contato, histórico.
- Importação por CSV com prevenção de duplicados; aviso de duplicidade no cadastro manual.
- Painel comercial com indicadores calculados (estados vazios quando não há dados).
- Central Impulsigo: visão executiva (MRR, ARR, ticket médio, inadimplência, recebidos, contratos, banco e arquivos),
  ativação manual, registro de pagamentos, cancelamento com motivo, histórico administrativo.
- Página comercial: bloco "Só o CRM"; FAQ; minutas de termos e política de privacidade.
- Documentação interna completa em `docs/`.

## 3. O que foi corrigido
5 políticas reavaliavam `auth.uid()` a cada linha (desempenho); 10 chaves estrangeiras sem índice; página de
login sem recuperação de acesso para quem não tem gerente.

## 4. Arquivos modificados
57 arquivos (+4.452/−57). Principais: `supabase/migrations/0018_crm_saas.sql`, `supabase/rollback/0018_crm_saas_down.sql`,
`src/dashboard/{crm,crmApi,LeadCrmPanels,BillingPanels,useFeatures}.ts(x)`, `src/onboarding/*`,
`src/pages/dashboard/{SalesDashboard,LeadImport}.tsx`, `src/pages/auth/{Signup,ResetPassword}.tsx`, `src/pages/legal/*`,
`src/lib/entitlements.ts`, `src/marketing/{offer.ts,corretor/CrmPlans.tsx}`, `docs/*`.

## 5. Migrations necessárias
0013 → 0014 → 0015 → 0016 → 0017 → 0018, nessa ordem, com autorização (procedimento em DEPLOYMENT.md).

## 6. Testes executados · 7. Resultados
| Suíte | Resultado |
| --- | --- |
| Banco real (PGlite): RLS, isolamento, planos, CRM, assinaturas, idempotência | 89/89 |
| Unitários (Vitest): paridade de planos, regras do CRM, CSV, métricas | 96/96 |
| Navegador — regressão do site e painel | 82/82 |
| Navegador — cartão, QR, vídeos | 19/19 |
| Navegador — CRM, importação, painel comercial, cadastro, termos, página comercial | 43/43 |
| Navegador — Central Impulsigo e onboarding (Supabase simulado) | 14/14 |
| Lint e TypeScript | sem avisos |

## 8. Pendências
Comissões previstas; personalizar etapas do funil; vários usuários no CRM avulso; exclusão de dados por autoatendimento;
gateway; WhatsApp oficial; IA; módulo de marketing.

## 9. Dependências externas
CNPJ e verificação na Meta (WhatsApp); revisão jurídica dos termos; SMTP próprio e URLs do Auth; dados da empresa nas minutas.

## 10. Custos adicionais
Supabase Pro US$ 25/mês e Vercel Pro US$ 20/mês (≈ R$ 243/mês). Gateway: só tarifas por cobrança. Nada contratado.

## 11. Riscos identificados
- O preview usa o banco de produção: não enviar formulários de teste por ele.
- Banco no plano gratuito: sem backup e pausa por inatividade.
- 4 contas de produção estão como assinatura ativa do plano "premium": o MRR vai contá-las até você ajustar a mensalidade (0 para contas internas).
- Plano 360° depende de horas da equipe (≈ 10 clientes por pessoa).
- Oferta Fundadores escondida com valores acima do Start.

## 12. Próxima etapa recomendada
Autorizar Supabase Pro → backup → aplicar 0013–0018 → publicar → primeira venda com ativação manual.
Em paralelo: abrir conta no gateway (Asaas) e iniciar a verificação na Meta.
