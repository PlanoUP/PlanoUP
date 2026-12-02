# Planos comerciais

> Fonte única no código: `src/lib/entitlements.ts` (painel) = tabela `plans` (banco) = `src/marketing/offer.ts` (página).
> O teste `plans.test.ts` garante que os três dizem a mesma coisa. Atualizado em 02/12/2026.

## Planos completos (site + painel) — Tabela Comercial 2026

| Plano | Código no banco | Implantação | Mensalidade | Imóveis / fotos | CRM | Site |
| --- | --- | --- | --- | --- | --- | --- |
| Impulsigo Start | `presenca_pro` | R$ 597 | R$ 59,90 | 50 / 20 | Não (contatos chegam; sem agenda/propostas/funil avançado) | Sim |
| Impulsigo Pro | `corretor_premium` | R$ 1.197 | R$ 119,90 | 150 / 30, 3 vídeos | Sim | Sim + domínio próprio, QR por imóvel, 3D |
| Impulsigo 360° | `corretor_360` | R$ 1.797 | R$ 1.197 | 150 / 30, 3 vídeos | Sim | Sim + serviços de marketing (verba de anúncios à parte) |

Os códigos `presenca_pro` e `corretor_premium` são antigos e foram mantidos para não mexer em contas.

## CRM avulso (sem site) — migration 0018

| Plano | Código | Mensalidade | Situação | Recursos |
| --- | --- | --- | --- | --- |
| CRM Essencial | `crm_essencial` | R$ 49,90 | **À venda** | Funil, ficha, agenda, propostas, painel comercial, follow-up assistido, importação CSV |
| CRM Connect | `crm_connect` | R$ 99,90 (proposta) | Fora da venda | + WhatsApp oficial (não operacional) |
| CRM Intelligence | `crm_intelligence` | R$ 199,90 (proposta) | Fora da venda | + agentes de IA, franquia de 300 conversas (não operacional) |

Connect e Intelligence aparecem na página como "em breve", sem preço. Para escondê-los: `SHOW_UPCOMING_CRM = false` em `offer.ts`.

## Planos das imobiliárias

`start`, `pro`, `premium` (e o legado `corretor`, fora da venda): **não alterar**. Não têm as chaves novas de
recurso, então seguem com CRM e site liberados.

## Como uma venda acontece hoje (sem gateway)

1. Cliente cria a conta em `/cadastro` (ou pela página "Criar minha conta"), escolhe o plano no 1º acesso.
2. Conta nasce `pending` + assinatura `trialing` com o valor do plano. Nada é cobrado.
3. Impulsigo combina o pagamento (Pix/boleto/cartão fora do sistema).
4. Na Central Impulsigo: **Ativar assinatura e conta** → **Registrar pagamento** (implantação e mensalidade).
   Mensalidade registrada estende o período pago em 1 mês.
5. Atraso: aparece como "Pagamento em atraso" quando o período vence além da tolerância (padrão 5 dias).
   Suspensão é manual (botão "Suspender"); não apaga dados.

## Adicionais (arquitetura pronta, preços não definidos)

Usuários adicionais, franquias extras de IA, armazenamento, produção audiovisual, tráfego, integrações:
registrar como pagamento `addon` até haver catálogo próprio. **Não definir preços sem aprovação.**

## Pendências comerciais

- Oferta Fundadores (`FOUNDERS_OFFER`, escondida) ainda tem R$ 497 + R$ 99/mês: maior que o novo Start. Rever ou remover.
- Selo "Mais escolhido" no Pro: decisão do dono (mantido).
- "Comissões previstas" no painel comercial: precisa de um campo de percentual de comissão por conta (não feito).
