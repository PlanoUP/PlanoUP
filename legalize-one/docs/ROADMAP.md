# Roadmap

## P0 — Primeira venda (estado em 02/12/2026)

| Item | Situação |
| --- | --- |
| Auditoria do sistema | Feita |
| Backup | Procedimento pronto; depende do Supabase Pro |
| Validação das migrations 0013–0018 | Testadas em Postgres real (89 testes); aplicar em produção depende de autorização |
| Segurança básica e isolamento | RLS + testes; ligar proteção de senhas vazadas |
| CRM independente (sem site) | Pronto (CRM Essencial) |
| CRM Essencial | Pronto: funil, ficha, agenda, propostas, painel comercial, follow-up assistido, CSV, duplicados |
| Planos e permissões no banco | Prontos (`crm`, `public_site`) |
| Onboarding + primeiros passos | Prontos |
| Ativação manual de clientes | Pronta (Central Impulsigo) |
| Super Admin essencial | Pronto: MRR/ARR, clientes por plano, inadimplência, pagamentos, log, infraestrutura |
| Página comercial | Atualizada (planos completos + CRM avulso) |
| Demonstração funcional | Existente (`/demonstracao`), com as telas novas do CRM |

## P1 — Automação comercial

- Gateway de pagamento (recomendação: Asaas) com webhook e assinatura recorrente.
- WhatsApp oficial (Tech Provider + Embedded Signup), central de atendimento, templates.
- Follow-up automatizado (só após WhatsApp oficial e consentimento).
- Personalizar nomes/ocultar etapas do funil por conta.
- Comissões previstas (percentual por conta) no painel comercial.
- Exclusão de dados a pedido (autoatendimento) e retenção automática após cancelamento.
- Vários usuários no CRM avulso (equipe) e responsável por contato no plano solo.

## P2 — Inteligência artificial

Agentes de qualificação, recomendação de imóveis, agendamento, follow-up inteligente e copiloto; franquias e
monitoramento de custos (ver INTEGRATIONS.md).

## P3 — Expansão

Módulo de marketing (calendário, aprovação de criativos, entregáveis do 360°), equipes, relatórios avançados,
novos segmentos (o CRM já aceita segmento "outro"), integrações adicionais.
