# Banco de dados (Supabase / Postgres)

Migrations em `supabase/migrations` (ordem numérica), reversões em `supabase/rollback`, testes em
`supabase/tests/rls.test.mjs`.

| Migration | Conteúdo | Produção |
| --- | --- | --- |
| 0001–0012 | Fundação multiempresa, imóveis, contatos, métricas, plataforma, MFA, corretor, clientes | **Aplicadas** |
| 0013 | Funil de 8 etapas (enum) e status `pending` | Pendente |
| 0014 | Agenda (`crm_tasks`), propostas, histórico (`lead_events`), cadastro aberto | Pendente |
| 0015 | Planos do corretor, limite de fotos, buckets 5 MB | Pendente |
| 0016 | Vídeos nos anúncios | Pendente |
| 0017 | Tabela Comercial 2026 (Start/Pro/360°) | Pendente |
| 0018 | CRM avulso, recursos por plano, assinaturas, pagamentos, log, campos do CRM, índices | Pendente |

Ordem obrigatória: 0013 → 0014 → 0015 → 0016 → 0017 → 0018 (0013 sozinha, por causa do enum).

## Tabelas principais

| Tabela | Para quê |
| --- | --- |
| `tenants` | Conta (imobiliária ou corretor/CRM). `kind`, `status`, `plan_code` |
| `tenant_members` | Usuário × conta × papel |
| `plans` | Catálogo: preços, limites e recursos (JSON) |
| `subscriptions` | Assinatura da conta: status, período pago, valores, tolerância, cancelamento |
| `subscription_payments` | Pagamentos registrados (implantação, mensalidade, adicional, estorno) |
| `platform_audit_log` | Log administrativo (criação de conta, mudanças de assinatura, pagamentos) |
| `tenant_onboarding` | Respostas do cadastro (empresa, segmento, objetivo, plano pedido) |
| `brokers` | Corretores e perfil público |
| `properties`, `property_media` | Imóveis, fotos e vídeos |
| `leads` | Contatos: etapa, origem, UTM, **etiquetas, valor, interesse, faixa de investimento, preferências, motivo de perda, data da etapa, último atendimento** |
| `lead_notes`, `lead_events` | Anotações e histórico (eventos escritos por gatilhos; `contact` = atendimento registrado) |
| `crm_tasks`, `proposals` | Agenda e propostas (só planos com CRM) |
| `clients`, `client_documents`, `client_events` | Processo de compra/financiamento (imobiliárias) |
| `analytics_events` | Visitas e cliques do site (escrita só por `track_event`) |

## Funções expostas (RPC)

Públicas (anon): `resolve_tenant`, `get_tenant_profile`, `get_published_*`, `get_broker_*`, `submit_lead`,
`submit_broker_lead`, `track_event`.

Logado: `create_tenant_with_owner`, `create_solo_account`, `create_account`, `tenant_entitlements`,
`tenant_metrics`, `register_lead_contact`.

Admin (aal2): `platform_list_tenants`, `platform_create_tenant`, `platform_update_tenant`, `platform_add_domain`,
`platform_set_subscription`, `platform_record_payment`, `platform_overview`, `platform_tenant_billing`.
