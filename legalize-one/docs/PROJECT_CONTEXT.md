# Impulsigo — contexto do projeto

> Leia primeiro. Resume o que é o produto, o estado atual e as regras que valem em qualquer sessão.
> Atualizado em 02/12/2026.

## O que é

A **Impulsigo** é a empresa de Diogo Arthur Bezerra que vende presença digital e gestão comercial para
profissionais, começando pelo mercado imobiliário. O mesmo sistema (este repositório, nascido como
"Legalize One") atende:

| Vertical | O que vende | Situação |
| --- | --- | --- |
| Impulsigo Web | Site do corretor, catálogo de imóveis, cartão digital com QR, tour 360°/3D | Operacional |
| Impulsigo CRM | Funil, ficha do cliente, agenda, propostas, painel comercial, follow-up assistido | Essencial pronto (preview); Connect/Intelligence planejados |
| Impulsigo Growth | Criativos, vídeos, tráfego pago (serviço humano, plano 360°) | Vendido como serviço; módulo de acompanhamento não iniciado |

O site da imobiliária Legalize (tenant `legalize`) continua no mesmo código e não pode quebrar.

## Endereços

- Produção: https://impulsigo.vercel.app (`/inicio`, `/corretores`, `/entrar`, `/dashboard`, `/demonstracao`).
- Repositório: GitHub `PlanoUP/PlanoUP` (pasta `legalize-one`). Projeto Vercel `legalize-one`.
- Banco: Supabase `nngmusfeumqwvmcjrgrz` (organização PlanoUp, plano **gratuito**). Produção na migration **0012**.
- Branch de produção: `claude/relaxed-bardeen-opdjf2` (**não fazer push direto**).
- Branch de trabalho atual: `claude/impulsigo-comercial-fase2` (preview).

## Regras inegociáveis (pedidas pelo dono)

- Nada vai para produção, nenhuma migration é aplicada em produção e nenhum serviço pago é contratado sem autorização explícita.
- Sem operações destrutivas no banco; sem apagar dados ou funcionalidades.
- Sem credenciais no código; nada privado exposto.
- Sem depoimentos, números de clientes ou resultados inventados. Recursos indisponíveis não são anunciados como disponíveis.
- Planos das imobiliárias (`start`, `pro`, `premium`) não mudam.
- Valores e condições comerciais só mudam com autorização.
- A demonstração não acessa nem modifica dados de produção.

## Onde está cada coisa

- Visão técnica: [ARCHITECTURE.md](ARCHITECTURE.md) · Banco: [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md)
- Planos e preços: [COMMERCIAL_PLANS.md](COMMERCIAL_PLANS.md) · Segurança/LGPD: [SECURITY.md](SECURITY.md)
- Integrações (WhatsApp, IA, pagamento): [INTEGRATIONS.md](INTEGRATIONS.md)
- Publicação: [DEPLOYMENT.md](DEPLOYMENT.md) · Pendências: [ROADMAP.md](ROADMAP.md) · Histórico: [CHANGELOG.md](CHANGELOG.md)
- Prontidão comercial (checklist): [PRONTIDAO-COMERCIAL.md](PRONTIDAO-COMERCIAL.md)
- Estudo de custos e guia da API do WhatsApp + IA: documento "Impulsigo — Custos do CRM em escala e guia da API do WhatsApp + IA" (Claude Docs).
