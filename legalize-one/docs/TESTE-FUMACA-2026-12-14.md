# Teste de fumaça — 14/12/2026

Objetivo: confirmar, antes de cobrar o primeiro cliente (corretor, plano Pro com implantação assistida),
que o fluxo completo funciona em produção.

## Como foi feito

- **Banco de produção** (Supabase `nngmusfeumqwvmcjrgrz`): os passos 1 a 9 rodaram como os papéis
  reais (visitante anônimo, cliente logado, admin da plataforma com verificação em duas etapas). Tudo
  rodou dentro de um único bloco SQL que termina com erro proposital, então o Postgres desfez tudo.
  Depois do teste, a conferência deu 0 contas, 0 usuários e 0 contatos de teste.
- **Telas**: suíte funcional local (Playwright, `qa/func.py`) no build atual em modo demonstração,
  com **86/86 verificações OK**: painel, CRM, mudança de etapa, agenda, PWA e catálogo.
- **Sem navegador em produção nesta sessão**: o Claude in Chrome e o navegador do app desktop não
  estavam conectados, e a rede do ambiente bloqueia `impulsigo.vercel.app` e `*.supabase.co`. Por isso,
  os passos que dependem da tela real ou de e-mail ficaram como **pendentes de execução manual**.
- Build completo (`npm run build`), `npm test` (108), `npm run test:db` (90, com a 0019) e lint: OK.

## Checklist

| # | Passo | Resultado | Como foi verificado / observação |
|---|-------|-----------|----------------------------------|
| 1 | Cadastro novo (e-mail e senha) | OK no banco · tela pendente | O usuário é criado e o perfil nasce automaticamente. A tela `/cadastro` não foi aberta em produção nesta sessão. A confirmação de e-mail está **desligada** desde 02/12 (ver "E-mail"). |
| 2 | Conta nasce pendente | OK | `create_account` → conta `pending` e assinatura `trialing` (Pro, R$ 1.197 + R$ 119,90). |
| 2a | Cliente publica a página antes da ativação | OK | O dono consegue preencher e publicar; o público **não** vê a página enquanto a conta está pendente. |
| 2b | Cliente tenta se autoativar | OK (bloqueado) | `platform_update_tenant` responde `not_allowed`. |
| 3 | Ativação manual na Central Impulsigo | OK | Só funciona para o admin **com verificação em duas etapas** (aal2); sem ela, é bloqueada. A conta real ativada hoje (`legalize-solucoes-imobiliaria`, criada 11h14, ativada 11h22) confirma o fluxo em produção. |
| 3b | Página do corretor no ar após ativar | OK | `get_broker_profile` passa a devolver a página. |
| 4 | Onboarding ("Vamos configurar sua conta") | OK no banco · tela pendente | Mesmo RPC do passo 2 (nome, WhatsApp, segmento, objetivo). Valores válidos de objetivo: `organizar_leads`, `vender_mais`, `presenca_digital`, `atendimento_whatsapp`, `outro`. |
| 5 | Importar CSV de teste | OK | Mesmo insert do importador (3 contatos, origem `importacao`). |
| 6 | Mover contato no funil | OK | Etapa muda e o histórico (`lead_events`) registra. Ao criar proposta, o contato avança sozinho para "Proposta". |
| 7 | Criar proposta | OK | R$ 350.000, "À vista". |
| 8 | Agendar follow-up | OK | Tarefa `follow_up` para daqui a 2 dias. |
| 9 | Formulário público gera lead | OK | `submit_broker_lead` como visitante anônimo cria o contato, que fica aguardando o aviso. |
| 9b | E-mail de aviso de novo lead | **BLOQUEADO** | Falta domínio próprio verificado no Resend. Até lá, a função `notify-lead` (código novo) **não envia** e **não marca** o contato como avisado. O contato chega normalmente no painel. Ver "Ações manuais". |
| 10 | Recuperação de senha | **BLOQUEADO para clientes** | O código está certo: `/redefinir-senha` usa `window.location.origin`, e as URLs estão liberadas no Supabase Auth. Mas o e-mail ainda sai pelo SMTP padrão do Supabase, que **só entrega para membros da equipe do projeto** e tem limite baixo de envio. Funciona para você (02/12, Hotmail), não para o cliente. Solução: SMTP próprio (Resend). Contorno até lá: você, como admin da plataforma, gera uma senha temporária na tela Equipe da conta do cliente ("Gerar nova senha"), e o cliente troca a senha no primeiro acesso. |

## Achados durante o teste

- **Risco corrigido (aguardando aplicação):** a função legada `create_tenant_with_owner` permitia que
  qualquer usuário logado criasse uma imobiliária **já ativa**, sem pagar. O app não a usa. A migration
  `0019_fecha_cadastro_legado.sql` só tira a permissão pela API. Testada localmente e **não aplicada**
  em produção (precisa da sua autorização). Hoje não há nenhuma conta criada por esse caminho.
- Nenhuma chamada da `notify-lead` nas últimas 24 h.

## Para repetir o teste no navegador (quando houver um disponível)

1. Abrir `https://impulsigo.vercel.app/corretores` → "Contratar o Impulsigo Pro" → criar conta com um
   e-mail seu (ex.: `seuemail+teste1@gmail.com`).
2. Preencher "Vamos configurar sua conta" → ver o aviso "Conta aguardando ativação".
3. Entrar como admin (com o código de duas etapas) → `/dashboard/plataforma` → "Aprovar conta".
4. Na conta de teste: Contatos → Importar CSV (3 linhas) → mover 1 contato → criar proposta → agendar retorno.
5. Abrir `/corretor/<endereço>` em aba anônima → enviar o formulário → ver o contato no painel
   (e o e-mail de aviso, depois do Resend).
6. Sair → "Esqueci minha senha" → abrir o link do e-mail → definir nova senha (depois do SMTP próprio).
7. Na Central, **suspender** a conta de teste ao terminar (não apagar).
