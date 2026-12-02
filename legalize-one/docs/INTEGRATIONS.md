# Integrações

## Em uso

| Integração | Para quê | Onde | Custo |
| --- | --- | --- | --- |
| Supabase (Postgres, Auth, Storage, Edge Functions) | Banco, login, fotos, funções | `src/lib/supabase.ts`, `supabase/` | Plano gratuito hoje; Pro US$ 25/mês recomendado |
| Vercel | Hospedagem e funções `/api` | `vercel.json`, `api/` | Plano atual a confirmar; Hobby não permite uso comercial (Pro US$ 20/mês) |
| Resend | E-mail de contato novo (`notify-lead`) | `supabase/functions/notify-lead` | Só envia com `RESEND_API_KEY` configurada |
| WhatsApp por link (`wa.me`) | Botões de contato e follow-up assistido | `src/lib/whatsapp.ts`, `LeadCrmPanels.tsx` | Gratuito; não envia nada sozinho |
| YouTube / Vimeo (embed sem cookies) | Vídeos nos anúncios | `src/lib/video.ts` | Gratuito |
| QR Code (`uqr`, local) | Cartão digital e QR por imóvel | `src/lib/qr.ts` | Gratuito |

Nenhuma credencial fica no código. Variáveis públicas: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
Segredos só no Supabase (Edge Functions) e na Vercel.

## WhatsApp oficial (CRM Connect) — planejado, não operacional

**Decisão:** usar a WhatsApp Business Platform (Cloud API) da Meta como **Tech Provider**, com cadastro
incorporado (Embedded Signup): cada corretor conecta o próprio número e paga as mensagens direto à Meta;
a Impulsigo cobra só a mensalidade. **Não usar APIs não oficiais** (Evolution, Z-API etc.) como solução comercial.
A viabilidade do faturamento direto e da coexistência (app no celular + API no mesmo número) precisa ser
confirmada na documentação vigente da Meta no momento da implantação.

### Arquitetura prevista

```
Meta Cloud API ──webhook (assinatura X-Hub-Signature-256)──► Edge Function `whatsapp-webhook`
   ▲                                                            │ grava em whatsapp_messages (idempotente pelo id da Meta)
   │                                                            ▼
Edge Function `whatsapp-send` ◄── painel (Central de atendimento) ── Postgres (RLS por tenant)
```

Tabelas previstas (migration futura): `whatsapp_accounts` (tenant, waba_id, phone_number_id, status; token
cifrado com Supabase Vault), `whatsapp_conversations` (lead, janela de 24 h, atendimento humano/IA),
`whatsapp_messages` (id externo único para não duplicar, direção, status), `whatsapp_templates`.
Fila: tabela de envios pendentes + tentativas com espera crescente; log de erros por conta.

### Checklist para você (dependências externas)

- [ ] CNPJ ativo da Impulsigo (a verificação empresarial da Meta pede documentos da empresa).
- [ ] Conta Meta Business (Business Manager) da Impulsigo, com domínio verificado.
- [ ] Verificação empresarial aprovada.
- [ ] App no Meta for Developers (tipo Business) com o produto WhatsApp.
- [ ] Cadastro como Tech Provider e configuração do Embedded Signup.
- [ ] Revisão do app (App Review) com as permissões `whatsapp_business_management` e `whatsapp_business_messaging`.
- [ ] Número de teste para homologação.
- [ ] Modelos de mensagem (templates) de follow-up aprovados.
- [ ] Política de privacidade pública com o uso do WhatsApp (minuta pronta, revisão jurídica pendente).

Enquanto isso, o módulo fica fora da venda (`crm_connect` inativo) e nada é anunciado como disponível.

## IA (CRM Intelligence) — planejado, não operacional

- **Independente de fornecedor:** uma Edge Function `ai-gateway` com adaptadores (Anthropic, Google, OpenAI),
  escolhidos por tarefa: modelo econômico para qualificação e resumo; modelo maior só quando necessário.
- **Contexto mínimo por mensagem:** consulta estruturada ao catálogo (filtros por preço, quartos, região) em vez
  de mandar o catálogo inteiro; resumo da conversa em vez do histórico completo; cache do prompt fixo.
- **Uma "conversa"** = sessão de um contato com a IA que se encerra após 24 h sem mensagens ou quando o
  corretor assume; limite de mensagens por conversa para impedir consumo ilimitado.
- **Consumo por cliente** (tabela futura `ai_usage`): conversas, mensagens, tokens de entrada/saída, modelo,
  custo estimado; alertas em 70% e 90% da franquia; bloqueio ao atingir o limite, mantendo o atendimento humano.
- **Segurança:** aviso de que é IA; botão de assumir a conversa; IA só lê dados do próprio tenant (RLS);
  ações (mover etapa, agendar) validadas no banco; nunca inventa imóvel, preço ou condição.
- A franquia do Intelligence está no banco (`limits.ai_conversations_per_month = 300`).
- **Não contratar API paga sem autorização.** Revalidar preços antes de definir custo real.

## Pagamentos (recomendação, sem contratar)

Hoje: **ativação manual** (Central Impulsigo registra pagamentos e período pago). Isso já permite vender.

Recomendação para automatizar: **Asaas**, pela combinação de Pix, boleto e cartão recorrente, sem mensalidade,
webhooks e conta PJ. Tarifas publicadas (consulta de 16/10/2026): R$ 1,99 por Pix ou boleto recebido e
R$ 0,49 + 2,99% no cartão à vista; promoção de 3 meses para novos clientes. Também oferece Pix Automático
para assinaturas. Alternativas avaliadas: Mercado Pago (assinaturas só cartão/saldo), Stripe (Pix Automático
em assinaturas; tarifas brasileiras não confirmadas), iugu (planos com mensalidade).

Integração prevista: assinatura no Asaas por cliente → webhook (Edge Function `billing-webhook`, assinatura
validada) → `platform_record_payment` + atualização de status; idempotência pelo id do pagamento.
