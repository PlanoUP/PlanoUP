# Checklist de prontidão comercial

Legenda: **Operacional** · **Em desenvolvimento** · **Aguardando configuração** · **Aguardando aprovação externa** ·
**Aguardando autorização financeira** · **Não iniciado**

| Item | Situação | O que falta |
| --- | --- | --- |
| Site do corretor + catálogo (Start/Pro/360°) | Operacional | — |
| Página comercial com planos da Tabela 2026 | Aguardando autorização | Aprovar e publicar o preview |
| Cadastro pelo site + onboarding | Aguardando configuração | Migrations 0013–0018; URLs e SMTP do Auth |
| Recuperação de acesso | Aguardando configuração | URL `/redefinir-senha` no Auth; SMTP próprio |
| CRM Essencial (funil, ficha, agenda, propostas, painel) | Aguardando autorização | Migrations em produção |
| Importação CSV e aviso de duplicados | Aguardando autorização | Migrations em produção |
| Follow-up assistido (sem envio automático) | Aguardando autorização | Migrations em produção |
| Permissões por plano no banco | Aguardando autorização | Migration 0018 |
| Ativação manual + registro de pagamentos | Aguardando autorização | Migration 0018 |
| Visão executiva (MRR, inadimplência) | Aguardando autorização | Migration 0018; marcar contas internas com mensalidade 0 |
| Backups | Aguardando autorização financeira | Supabase Pro (US$ 25/mês) |
| Hospedagem comercial | Aguardando autorização financeira | Confirmar/contratar Vercel Pro (US$ 20/mês) |
| Proteção contra senhas vazadas | Aguardando configuração | Ligar no Supabase (Pro) |
| Termos de uso e política de privacidade | Aguardando aprovação externa | Revisão jurídica + dados da empresa |
| Gateway de pagamento | Não iniciado | Decidir (recomendado: Asaas) e criar conta |
| WhatsApp oficial (Connect) | Aguardando aprovação externa | CNPJ, verificação Meta, Tech Provider, App Review |
| Agentes de IA (Intelligence) | Não iniciado | Autorizar API e teto de gasto; depende do WhatsApp |
| Módulo de marketing (360°) | Não iniciado | P3 |
| Número comercial de WhatsApp na página | Aguardando configuração | Preencher `COMMERCIAL_WHATSAPP` |
