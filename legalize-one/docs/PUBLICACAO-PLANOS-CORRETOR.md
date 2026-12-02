# Impulsigo Corretor — publicação dos planos, limites e diferenciais (Fases 1 e 2)

Branch: `claude/impulsigo-comercial-fase2` (inclui a Fase 1). Nada disto foi aplicado em produção.

## O que precisa existir em produção

| Item | Situação hoje | Necessário antes do primeiro cliente pagante |
|---|---|---|
| Supabase | Plano Free (1 GB de arquivos, 5 GB de transferência, pausa após 1 semana sem uso, sem backup) | Supabase Pro |
| Vercel | Verificar o plano da equipe "PlanoUp" no painel | Plano Pro (o Hobby é só para uso pessoal e não comercial) |
| Migrations 0013–0017 | Só locais | Aplicadas nesta ordem |
| Proteção contra senhas vazadas (Supabase Auth) | Desligada | Ligar (Authentication → Policies) |

## Procedimento de publicação segura

1. **Backup.** No Supabase Pro, confirme que o backup diário do dia existe (Database → Backups). Além dele, faça um dump manual
   (Supabase CLI, com o projeto vinculado):
   ```
   supabase db dump --linked -f backup-$(date +%Y%m%d)-schema.sql
   supabase db dump --linked --data-only -f backup-$(date +%Y%m%d)-dados.sql
   ```
2. **Migrations, uma por vez e nesta ordem** (cada uma roda na sua própria transação; se falhar, nada fica pela metade):
   `0013_crm_stages.sql` → `0014_corretor_fase01.sql` → `0015_planos_comerciais.sql` → `0016_videos_imoveis.sql` → `0017_tabela_comercial_2026.sql`.
   A 0013 precisa terminar antes da 0014 (valores novos de enum só valem depois do commit).
3. **Conferência no banco:**
   ```sql
   select code, setup_fee, monthly_fee, limits, features, active from public.plans order by position;
   select tgname from pg_trigger where tgrelid = 'public.property_media'::regclass and not tgisinternal;
   select id, file_size_limit, allowed_mime_types from storage.buckets;
   ```
   Esperado: Presença Pro 0 / 69,90 / 50 imóveis / 20 fotos; Premium 0 / 119,90 / 150 imóveis / 30 fotos / 3 vídeos;
   trigger `property_media_plan`; buckets públicos com 5 MB e só imagens. Rode também os avisos de segurança do Supabase.
4. **Publicar o site** (só depois do banco): apontar `impulsigo.vercel.app` para o deploy desta branch.
   O código novo depende da 0016 para validar vídeos; o código atual funciona com o banco novo.
5. **Cliente novo:** cadastro (`create_solo_account`, entra no Presença Pro aguardando aprovação) → o admin da plataforma
   aprova e, se for o caso, muda para o Premium em Plataforma (`platform_update_tenant`). Upgrade e downgrade não apagam nada:
   o limite só impede itens novos.

## Tabela Comercial 2026 (migration 0017)

- Impulsigo Start (código `presenca_pro`): R$ 597 de implantação + R$ 59,90/mês; 50 imóveis, 20 fotos.
- Impulsigo Pro (código `corretor_premium`): R$ 1.197 + R$ 119,90/mês; 150 imóveis, 30 fotos.
- Impulsigo 360° (código `corretor_360`, novo): R$ 1.797 + R$ 1.197/mês; recursos do Pro + serviços de marketing.
- Códigos antigos mantidos para não mexer em contas; planos das imobiliárias inalterados.
- Os recursos de CRM (funil, agenda, dashboard) aparecem na página só a partir do Pro, mas o painel não bloqueia
  esses recursos no Start. Decidir se bloqueia antes de vender.

## Reversão

- Site: apontar o alias de volta para o deploy anterior (instantâneo).
- Banco: `supabase/rollback/0017_tabela_comercial_2026_down.sql`, depois `0016_videos_imoveis_down.sql` e `0015_planos_comerciais_down.sql`. Nenhum dos dois apaga
  contas, imóveis ou fotos. A 0013/0014 só acrescentam estruturas; desfazê-las exigiria apagar tabelas novas (não recomendado).

## Projeção de consumo (estimativa)

Premissas medidas ou declaradas:
- Foto enviada pelo painel: média de 211 KB e no máximo cerca de 300 KB (1920 px, WebP), mais uma miniatura de cerca de 45 KB.
  Medição feita com 8 fotos de teste de 4032×2688 px. Fotos reais com mais detalhe tendem ao teto de 300 KB.
- Mistura de clientes: 70% Presença Pro e 30% Premium. Receita média de R$ 84,90 por cliente/mês.
- Uso médio: Presença Pro com 20 imóveis × 12 fotos; Premium com 50 × 18. "Cheio": todos os limites usados.
- Transferência: cerca de 1,2 MB de fotos por visita (cards com miniatura + 3 fotos abertas).
  Médio = 1.500 visitas/cliente/mês; alto = 6.000.
- Banco: cerca de 50 MB/cliente/ano no uso médio (contatos e eventos de acesso); 160 MB no alto.
- Custo do Supabase Pro em US$, com metade da transferência servida pelo cache da CDN. Preços públicos de nov/2026.
  Não inclui Vercel nem domínio.

| Clientes | Arquivos (médio / cheio / pior caso) | Transferência/mês (médio / alto) | Banco após 12 meses (médio / alto) | Supabase/mês (médio / alto) | Receita/mês |
|---|---|---|---|---|---|
| 10 | 1,1 / 5 / 8 GB | 18 / 72 GB | 0,6 / 1,7 GB | US$ 25 / 25 | R$ 849 |
| 25 | 2,8 / 13 / 19 GB | 45 / 180 GB | 1,4 / 4,1 GB | US$ 25 / 25 | R$ 2.122 |
| 50 | 5,6 / 26 / 38 GB | 90 / 360 GB | 2,6 / 8,1 GB | US$ 25 / 25 | R$ 4.245 |
| 100 | 11 / 52 / 77 GB | 180 / 720 GB | 5,1 / 16 GB | US$ 25 / 39 | R$ 8.490 |
| 200 | 22 / 104 / 154 GB | 360 / 1.440 GB | 10 / 32 GB | US$ 25 / 86 (+ computação maior) | R$ 16.980 |
| 500 | 56 / 260 / 385 GB | 900 / 3.600 GB | 25 / 80 GB | US$ 51 / 226 (+ computação maior) | R$ 42.450 |

### Quando ampliar
- **Agora (antes do primeiro cliente pagante):** Supabase Pro. O Free comporta uns 2 clientes com uso alto de transferência,
  pausa por inatividade e não tem backup.
- **~100 clientes com uso alto:** a transferência passa da cota de 250 GB. O excedente custa pouco, mas vale acompanhar o
  painel de uso do Supabase todo mês.
- **~150–200 clientes:** subir a computação do banco de Micro para Small. Considerar o PITR (recuperação para qualquer momento)
  quando o volume de dados de clientes justificar.
- **~200 clientes com os limites cheios:** os arquivos passam de 100 GB (US$ 0,021/GB extra, barato).
- **Banco:** a tabela de eventos de acesso cresce sem parar. Com 200+ clientes, criar uma rotina para resumir eventos com
  mais de 13 meses (Fase futura).

## Segurança (verificado nesta etapa)
- Isolamento entre contas: 80 testes de banco (PGlite com os papéis do Supabase), incluindo os novos limites, upgrade,
  downgrade, vídeos e a reaplicação das migrations.
- Limites validados no banco (trigger), não só na tela: imóveis ativos (já existia), fotos por imóvel e vídeos por imóvel.
- Arquivos públicos (fotos e logos): só imagens de até 5 MB; escrita só pelo gestor da própria conta (pasta = id da conta).
  Documentos de clientes continuam em bucket privado.
- Avisos do Supabase: as funções públicas apontadas (catálogo, contato, cadastro) são intencionais e validam tudo no servidor.
  Pendência: ligar a proteção contra senhas vazadas.
