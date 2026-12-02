# Segurança, LGPD e isolamento entre clientes

## O que já existe (verificado em testes de banco)

- **RLS em todas as tabelas de negócio**; anônimo nunca lê tabelas base, só funções públicas validadas
  (`resolve_tenant`, `get_*`, `submit_lead`, `submit_broker_lead`, `track_event`).
- Funções `SECURITY DEFINER` com `search_path = ''` e nomes qualificados; trigger functions sem EXECUTE para a API.
- Teste "superfície pública intencional" lista toda função exposta: qualquer função nova exposta sem querer quebra o teste.
- **Verificação em duas etapas** exigida no banco para quem ativou e **obrigatória para o admin da plataforma** (aal2).
- Limites de plano e recursos aplicados por gatilho/política (a interface só reflete).
- Arquivos: fotos em bucket público por pasta do tenant (só imagens, 5 MB); documentos de clientes em bucket **privado** com link temporário.
- Pagamentos e log administrativo: só leitura para o cliente (pagamentos dele) e para o admin; escrita só pelas funções da plataforma (sem DELETE).
- Nenhuma chave privilegiada no front-end: o navegador usa só a chave pública (anon). A chave de serviço fica nas Edge Functions.

## Avisos do Supabase (02/12/2026, produção)

| Aviso | Situação |
| --- | --- |
| Funções SECURITY DEFINER executáveis por anon/authenticated | Intencionais (API pública documentada em 0002). Validam tudo no servidor. |
| Proteção contra senhas vazadas desligada | **Ligar** no painel do Supabase (Auth → Password security). Disponível no plano Pro. |
| Políticas reavaliando `auth.uid()` por linha (5) | Corrigido na 0018 (`(select auth.uid())`). |
| Chaves estrangeiras sem índice (23) | Principais indexadas na 0018. |

## Pendências antes da operação comercial

- [ ] Supabase Pro (backups diários; o plano gratuito pausa e não tem backup).
- [ ] Ligar proteção contra senhas vazadas.
- [ ] Configurar URLs de redirecionamento do Auth (`/dashboard`, `/redefinir-senha`) e SMTP próprio para e-mails de confirmação/recuperação.
- [ ] Limite de tentativas (rate limit): Supabase Auth já limita login/cadastro; formulários públicos usam `submit_lead` com validação. Avaliar Vercel Firewall se houver abuso.
- [ ] Revisão jurídica dos termos e da política ([legal/REVISAO-JURIDICA.md](legal/REVISAO-JURIDICA.md)).

## LGPD

| Mecanismo | Situação |
| --- | --- |
| Consentimento no formulário de contato do site | Existe (checkbox) |
| Aceite dos termos e da política no cadastro | Implementado (`/cadastro`) |
| Transparência (termos, política) | Minutas em `/termos` e `/politica-de-privacidade` (revisão jurídica pendente) |
| Exportação dos dados | Contatos e imóveis exportam em CSV pelo painel |
| Exclusão a pedido | Manual pela Impulsigo (sem autoatendimento ainda) |
| Retenção após cancelamento | Prazo a definir nos termos; dados não são apagados automaticamente |
| Cancelamento de comunicações | Follow-up é manual (o sistema não envia mensagens) |
| Transparência sobre IA | Regra definida para quando houver agentes (aviso ao cliente + atendimento humano) |
