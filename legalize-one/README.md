# Legalize One

> **Impulsigo:** comece por [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) (contexto, regras, arquitetura, planos, segurança,
> integrações, banco, roadmap, publicação e checklist de prontidão comercial).

Plataforma imobiliária da **Legalize Soluções Imobiliárias** — _do documento à chave._

React + TypeScript + Vite + Tailwind CSS v4 + React Router + Lucide.

## Versão atual — LEGALIZE ONE · V1 3D EXPERIENCE

| Item            | Valor                                                             |
| --------------- | ----------------------------------------------------------------- |
| Versão          | **1.0.0** (`package.json`)                                        |
| Tag Git         | `legalize-one-v1-3d-experience`                                   |
| Estado          | Demonstração (dados mock, sem backend/login)                      |
| Production      | V1 publicada em 30/09/2026 — `legalize-one.vercel.app`            |

Checkpoint criado antes de novas funcionalidades. Para voltar a este estado:
`git checkout legalize-one-v1-3d-experience`.

**Após a V1 (em Preview):** na Home, o destaque do Legalize 3D Experience passou a ser o modelo 3D interativo
(vitrine com a capa do modelo + "Explorar modelo 3D", que abre o visualizador direto na página do imóvel); o tour
por fotos 360° virou opção secundária ("Fazer tour por fotos").

### Funcionalidades disponíveis

- **Home**: hero, busca com filtros, diferenciais, imóveis em destaque, seção Legalize 3D Experience (destaque para
  o modelo 3D interativo; tour por fotos 360° como secundário), linha do tempo da documentação e CTA final.
- **Imóveis** (`/imoveis`): listagem com filtros na URL (finalidade, região, tipo, preço, quartos, ordem); no celular,
  filtros em bottom sheet com contagem ao vivo. Selos distintos "3D interativo" (navy/dourado) e "Tour 3D" (verde).
- **Detalhes do imóvel** (`/imovel/:slug`): galeria, preço, especificações, diferenciais, documentação verificada,
  CTAs de WhatsApp/agendamento e imóveis relacionados.
- **Tour 360 (Legalize 3D Experience)**: modo imersivo com ambientes, planta sincronizada, hotspots
  (navegação/informação/destaque), transições e abertura por URL (`?tour=<cena>`).
- **Modelo 3D interativo (GLB)**: capa → carregamento com progresso real → composição arquitetônica inicial;
  Visão geral · Planta (Terreno + cortes por pavimento) · Ambientes · Tela cheia; Redefinir visão; hotspots;
  CTA "Gostou do imóvel? · Agendar visita"; fallback quando o dispositivo não suporta WebGL ou o arquivo falha.
- **Vender** (`/vender`): formulário de captação em etapas.
- **Mobile first**: CTA fixo contextual, camadas acessíveis (Esc, foco, scroll travado), campos ≥ 16px, alvos ≥ 44px;
  no celular o modelo 3D abre imersivo (100dvh) e, ao fechar, a página volta à mesma posição.
- **Analytics**: todos os eventos passam por `track()` (dataLayer / Meta Pixel / GA4 quando configurados) —
  ver [Eventos](#eventos).

### Primeiro imóvel com modelo 3D

| Campo        | Valor                                                                    |
| ------------ | ------------------------------------------------------------------------ |
| Imóvel       | `lg-006` — Casa em condomínio, Capim Macio (Natal/RN)                    |
| Rota         | `/imovel/casa-condominio-capim-macio-natal` (seção `#modelo-3d`)         |
| Arquivo      | `public/models/casa-mobiliada/casa-mobiliada.glb` — 25,6 MB, original, sem conversão |
| Capa         | `public/models/casa-mobiliada/poster.webp` (80 KB, renderizada do próprio modelo) |
| Configuração | `casaMobiliadaModel` em `src/data/property3DConfig.ts`                   |
| Modelo       | 921 mil triângulos · 2207 malhas → 270 draw calls após otimização        |
| Ambientes    | Visão geral, Fachada, Sala, Cozinha, Área externa                        |
| Hotspots     | Garagem coberta, Cozinha integrada, Bancada em mármore                   |

### Arquitetura do 3D (resumo)

```
PropertyDetails
└─ Property3DExperience      capa, WebGL check, imersivo na URL (?modelo3d=1) — SEM three.js
   └─ lazy(Property3DViewer) chunk sob demanda (three + R3F + drei, ~272 KB gzip)
      ├─ loadModel.ts        fetch com progresso real + cancelamento → GLTFLoader.parseAsync
      ├─ prepareModel.ts     mescla por material, centraliza pelo bounding box, dispose
      ├─ Property3DCanvas    dpr [1, 1.5], frameloop "demand", luz leve + ambiente procedural
      │  ├─ Property3DControls   OrbitControls + transições esféricas, limites, intro de câmera
      │  │  └─ cameraGoals.ts   composição/planta/ambientes a partir do modelo e da tela
      │  └─ Property3DHotspots  marcadores DOM ancorados na geometria
      ├─ Property3DToolbar / Property3DLoader / Property3DFallback / Property3DErrorBoundary
      └─ BottomSheet         "Explore os ambientes"
```

Dados por imóvel: `has3DModel`, `model3DUrl`, `model3DPoster`, `model3DConfig` (`src/types/property.ts`,
`src/types/model3d.ts`). Detalhes em [Modelo 3D interativo (GLB)](#modelo-3d-interativo-glb).

### Limitações conhecidas

- **Performance real não medida em celulares**: testes automatizados rodam com WebGL por CPU (SwiftShader); FPS e
  tempo do primeiro quadro precisam ser medidos em aparelhos reais.
- **Arquivo pesado (25,6 MB)**: sem compressão (Draco/Meshopt) nem versão mobile reduzida; leitura e otimização
  rodam na thread principal (~1–2 s de travamento em aparelhos fracos, além da compilação do primeiro quadro).
- **Ambientes em corte ("casa de bonecas")**: sem caminhada em primeira pessoa pelo interior.
- **Planta**: "Terreno" mostra a cobertura como laje; pavimentos aparecem apenas em corte, por escolha do usuário.
- **Poucos hotspots** (3), todos ancorados em objetos nomeados; sem hotspot da piscina (geometria da água pouco confiável).
- **Mobile em retrato**: ambientes centralizados, mas com espaço livre acima do modelo.
- **Tablets (< 1024 px)** usam o modo imersivo do celular.
- **Dados de demonstração**: imóveis, fotos (Unsplash) e WhatsApp provisório (`5584999999999`); sem Supabase,
  login ou painel administrativo.
- **Previews protegidos** pela Vercel Authentication (acesso apenas ao time PlanoUp).

## Rodando

```bash
npm install
npm run dev      # desenvolvimento
npm run build    # typecheck + build de produção
npm run preview  # serve o build
```

Requer Node.js 22.x (fixado em `engines`). Copie `.env.example` para `.env`. Todas as variáveis são opcionais:
sem o Supabase o site roda no **modo V1** (catálogo local, marca Legalize).

```bash
npm run lint       # oxlint
npm run typecheck  # tsc -b
npm test           # testes unitários (Vitest) — src/__tests__
npm run test:db    # migrations + RLS em Postgres real embutido (PGlite) — supabase/tests
```

## Deploy na Vercel

O app fica na subpasta `legalize-one/` do repositório (a raiz contém outro projeto, PlanoUP).

| Configuração     | Valor                        |
| ---------------- | ---------------------------- |
| Root Directory   | `legalize-one`               |
| Framework Preset | Vite                         |
| Install Command  | `npm ci`                     |
| Build Command    | `npm run build`              |
| Output Directory | `dist`                       |
| Node.js          | 22.x                         |

`vercel.json` (dentro de `legalize-one/`) já define esses comandos, o fallback de SPA
(qualquer rota que não seja arquivo estático → `index.html`, permitindo refresh em `/imoveis` e `/imovel/:slug`)
e cache imutável para `/assets/*`. Arquivos inexistentes em `/assets/` retornam 404 real.

### Variáveis de ambiente

| Variável                       | Obrigatória | Uso                                                                  |
| ------------------------------ | ----------- | -------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`            | Não†        | Liga a plataforma (imobiliária, imóveis, leads e eventos no banco)   |
| `VITE_SUPABASE_ANON_KEY`       | Não†        | Chave pública (anon/publishable) do projeto Supabase                 |
| `VITE_SUPABASE_STORAGE_BUCKET` | Não         | Bucket das mídias (padrão `property-media`)                           |
| `VITE_DEFAULT_TENANT`          | Não         | Imobiliária quando o domínio não identifica nenhuma (padrão `legalize`) |
| `VITE_WHATSAPP_NUMBER`         | Não*        | WhatsApp no modo V1 (sem backend)                                    |
| `VITE_META_PIXEL_ID`           | Não         | Futuro                                                               |
| `VITE_GA_MEASUREMENT_ID`       | Não         | Futuro                                                               |

† As duas juntas ligam o backend; sem elas, modo V1. \* Sem ela o modo V1 usa o número provisório `5584999999999`.
Variáveis `VITE_*` são públicas e embutidas no build (refaça o deploy após alterar). A `service_role` do Supabase
**nunca** vai para o frontend.

## Plataforma SaaS (fundação multiempresa)

Nome da plataforma: **Impulsigo** (sigla IPG; `platform` em `src/config/site.ts`). Aparece no painel ("Administrador
Impulsigo", assinatura "Tecnologia Impulsigo"), no login, no aplicativo autenticador e no rodapé dos sites; cada
imobiliária mantém a própria marca no site.

Arquitetura, modelo de dados, riscos e roadmap: [`SAAS_AUDIT.md`](./SAAS_AUDIT.md).

- **Banco:** `supabase/migrations/0001_saas_foundation.sql` (tabelas por `tenant_id`, RLS em todas, RPCs
  `resolve_tenant` / `submit_lead` / `track_event` / `create_tenant_with_owner`, limites de plano, Storage por
  pasta de tenant) + `0002_harden_api_surface.sql` (views e auxiliares de autorização no schema `private`, fora da
  API; o site lê por `get_tenant_profile` / `get_published_properties` / `get_published_media`) +
  `supabase/seed.sql` (planos provisórios e a Legalize como primeiro tenant).
- **Catálogo:** `supabase/seed_catalog.sql` importa os imóveis de `src/data` (fotos, tour 360 e 3D) para a Legalize.
  É gerado por `npm run catalog:export` (IDs determinísticos, idempotente) e o teste `catalog.test.ts` garante que o
  banco devolve exatamente o catálogo da V1.
- **Projeto Supabase:** `legalize-one` (ref `nngmusfeumqwvmcjrgrz`, São Paulo) com 0001, 0002, seed e catálogo
  aplicados.
- **Ativar num projeto Supabase:** `supabase link --project-ref <ref>` → `supabase db push` → rodar `supabase/seed.sql`
  e `supabase/seed_catalog.sql` no SQL Editor → definir `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` na Vercel → novo deploy. Promover o primeiro
  super admin: `update profiles set is_platform_admin = true where id = '<uuid do usuário>';` (SQL Editor).
- **Frontend:** `src/tenant/` (imobiliária ativa por domínio, tema por variáveis CSS, marca/contato),
  `src/lib/backend.ts` (modo duplo), `src/lib/supabase.ts` (cliente sob demanda), `src/services/repositories/`
  (imóveis do banco → mesmo tipo `Property`), `src/lib/eventSink.ts` + `attribution.ts` (eventos sem dados pessoais),
  `src/services/leadService.ts`, `src/lib/entitlements.ts` (planos), `src/lib/permissions.ts` (papéis), `src/auth/`.
- **Painel (área oculta, sem links no site, `noindex`):** `/entrar` e `/dashboard`.
  - Visão geral (imóveis por status, plano e uso) e **Imóveis**: lista com busca/filtros, cadastro e edição completos,
    publicação/arquivamento, exclusão e **fotos** (envio do celular/computador, otimização automática para WebP,
    ordem, capa). Código em `src/dashboard/` e `src/pages/dashboard/`.
  - Papéis: **Gerente** (owner/admin) gerencia tudo da imobiliária; **Corretor** cadastra rascunhos e edita só os
    próprios imóveis (status, destaque e "documentação verificada" ficam com o gerente — regra no banco, migration
    0003). Admin da plataforma alterna entre imobiliárias.
  - **Contatos**: caixa de entrada dos leads (formulários do site + contatos registrados pela equipe), situação
    (novo → em atendimento → visita agendada → em negociação → fechado/perdido), atendimento com 1 toque
    (WhatsApp com saudação, ligar, e-mail; contato novo vira "em atendimento"), corretor responsável, anotações
    da equipe, origem/campanha (UTM). Corretor vê e registra só os próprios contatos (migration 0004).
  - **Resultados** (só gerentes): visitantes, imóveis vistos, aberturas de 3D/tour, cliques para contato e contatos,
    com comparação ao período anterior (7/30/90 dias); visitantes por dia; funil do clique ao contato; origem dos
    visitantes; **Potencial de Conversão** por imóvel — regra explícita em `src/dashboard/conversion.ts`, explicada
    na tela. Números agregados no banco por `tenant_metrics` (migration 0005), sem expor eventos brutos.
  - **Equipe** (gerentes): criar acesso de gerente/corretor com senha temporária (mensagem pronta para WhatsApp),
    gerar nova senha, trocar papel, remover. Feito pela Edge Function `supabase/functions/team` (a chave de serviço
    fica só no servidor; regras em `core.ts`, testadas em `team.test.ts`). No primeiro acesso o painel exige a
    criação da senha pessoal (**Minha conta**). "Esqueci minha senha" orienta a pedir nova senha ao gerente.
  - **Minha imobiliária** (gerentes): nome, razão social, CRECI, logo (bucket `tenant-assets`), cores, WhatsApp,
    telefone, e-mail, endereço, horário e redes. O site inteiro usa esses dados (nome da marca nos textos, cores,
    logo, botões de WhatsApp) — outra imobiliária = outra configuração.
  - **Exportar planilha** (CSV para Excel) em Imóveis e Contatos: os dados são da imobiliária e servem de backup.
  - Celular: barra inferior com Visão geral, Imóveis, Contatos e **Mais** (demais telas).
  - **Imobiliárias clientes** (só admin da plataforma, `/dashboard/plataforma`): cria uma imobiliária nova (nome,
    endereço curto, plano, domínio opcional) já com o acesso do **gerente responsável** (senha temporária); lista
    as imobiliárias com responsável, usuários, imóveis e contatos; troca plano, suspende/reativa (tira o site do
    ar), liga domínios e abre o painel de cada uma. Banco: RPCs `platform_*` (migration 0006). Um domínio novo
    também precisa ser adicionado no projeto da Vercel (Domains) e apontado no DNS.
  - **Verificação em duas etapas** (senha + código de 6 números do Google/Microsoft Authenticator): ativada em
    **Minha conta** (QR code, chave manual ou "Abrir no aplicativo" no celular); a partir daí o login pede o código.
    **Obrigatória para o admin da plataforma** (sem ela o painel só abre "Minha conta"). Exigida no **banco**
    (migration 0007: as funções de autorização só liberam com a sessão `aal2` para quem ativou; poderes de
    plataforma só com `aal2`) e na função `team`, então uma senha vazada sozinha não abre dados. Celular perdido:
    o gerente usa **Desativar 2 etapas** em Equipe; para o admin da plataforma, remover o fator no Supabase
    (Authentication → Users → usuário → MFA).
  - **Aviso de contato novo por e-mail** (Edge Function `supabase/functions/notify-lead`, regras em `core.ts`, testadas
    em `notifyLead.test.ts`): o site chama a função logo após registrar o contato; ela avisa gerentes e o corretor
    responsável, uma única vez por contato (`leads.notified_at`, migration 0008). Envio pelo Resend: definir o segredo
    `RESEND_API_KEY` (e `RESEND_FROM` depois de verificar o domínio) em Supabase → Edge Functions → Secrets; sem ele,
    nada é enviado.
- **Imobiliárias internas:** `demo` ("Sua Imobiliária", demonstração com imóveis, contatos e visitas fictícios) e
  `impulsigo` (recebe os pedidos de demonstração da página de venda). Ficam fora dos totais da plataforma
  (`platform.internalSlugs`).
- **Páginas da Impulsigo:** `public/impulsigo/` (HTML estático servido pelo próprio app: `index.html` = empresa, `corretores.html` = Impulsigo Corretor, `imobiliarias.html` = Impulsigo Imobiliária; em impulsigo.vercel.app ficam em `/inicio`, `/corretores` e `/imobiliarias`; em qualquer outro endereço, em `/impulsigo/`). O formulário grava
  o pedido pela RPC pública `submit_lead` na imobiliária `impulsigo` e dispara o aviso por e-mail.
- **Pré-visualização:** `/?previa=<endereço-curto>` abre o site de uma imobiliária que ainda não tem domínio
  (faixa "Pré-visualização" no topo; `?previa=sair` volta). `/entrar?previa=<endereço-curto>` mostra o login com a
  marca dela.
- **Site:** "Prefiro que me liguem" na página do imóvel (vira contato ligado ao imóvel), página
  `/privacidade` (LGPD, com os dados da imobiliária) e aviso nos formulários.
- **Plano gratuito (medidas anti-quebra):** `api/keepalive.js` + `crons` no `vercel.json` consultam o banco 1x/dia
  para o Supabase não pausar por inatividade; exportação em planilha como cópia de segurança dos dados.
  - Sem backend, `/entrar` informa que o painel ainda não está ativo.

## Impulsigo Corretor — Fase 01 (em andamento, branch `claude/legalize-corretor-fase-01`)

Produto para o corretor autônomo sobre a mesma base (conta `kind = 'solo'`). Plano completo, gap por módulo e
decisões: documento "Impulsigo Corretor — Auditoria e plano da Fase 01". Marca da plataforma: **Impulsigo** (mantida).

| Entrega | Situação |
| ------- | -------- |
| `0013_crm_stages.sql`: funil em 8 etapas (`qualified`, `proposal`) e conta `pending` (cadastro aguardando aprovação) | Testada no PGlite. **Não aplicada no Supabase** |
| `0014_corretor_fase01.sql`: `crm_tasks` (tarefas/visitas), `proposals`, `lead_events` (histórico por gatilho), preços nos planos + Presença Pro e Premium, `brokers.social_links`/`seo_description`, RPC `create_solo_account` | Testada no PGlite (12 testes novos). **Não aplicada no Supabase** |
| Painel → **Meu site** (`/dashboard/meu-site`): perfil público do corretor sem código (foto, capa, apresentação, atuação, contato, redes, cor, publicar) | Pronto |
| Painel → **Contatos → Funil**: Kanban por etapa (arrastar no computador, seletor de etapa no celular) + lista | Pronto |
| Admin da plataforma: contas "Aguardando aprovação" + botão **Aprovar conta** | Pronto |
| Interface reconhece os planos `corretor`, `presenca_pro` e `corretor_premium` | Pronto |

**Demonstração do corretor autônomo (sem login, sem banco):** abra `/demo` (ou `/demonstracao`). A aba entra no
modo demonstração (`src/demo`): o app inteiro passa a usar um banco fictício em memória no navegador, com o corretor
Lucas Andrade, 8 imóveis, 14 contatos em todas as etapas e indicadores. Painel (`/dashboard`) e site público
(`/corretor/demo`) funcionam juntos — um contato enviado pelo site aparece no CRM. Faixa "DEMONSTRAÇÃO" em todas as
telas; nada vai ao Supabase; "Sair" (ou fechar a aba) desliga. O painel reconhece conta `solo` (corretor autônomo):
menu sem Equipe/Clientes/Minha imobiliária e textos de corretor.

**Compatível antes e depois da migração:** `src/dashboard/schema.ts` verifica se a tabela `crm_tasks` existe. Sem as
migrations, o painel usa o funil de 6 etapas e o "Meu site" sem as redes extras — o mesmo build roda nos dois bancos.
(O navegador registra um 404 dessa verificação enquanto o banco não for migrado; é esperado.)

**Aplicar no Supabase (somente com aprovação):** `0013` e `0014` nessa ordem, cada uma na sua transação
(`supabase db push` ou SQL Editor). São só acréscimos; rodar `npm run test:db` antes.

## Rotas

| Rota            | Página                                   |
| --------------- | ---------------------------------------- |
| `/`             | Home                                     |
| `/imoveis`      | Listagem com filtros na URL              |
| `/imovel/:slug` | Detalhes do imóvel (galeria, tour, docs) |
| `/vender`       | Captação de imóveis (formulário)         |
| `/entrar`       | Entrada do painel da imobiliária         |
| `/dashboard`    | Painel (protegido)                       |
| `/dashboard/meu-site` | Página pública do corretor (edição) |

Filtros da listagem via query string: `finalidade` (`venda`/`aluguel`), `regiao`, `tipo`, `preco`, `quartos`, `ordem`.

## Estrutura

```
src/
  components/
    layout/         Header, Footer, CTA mobile fixo, SiteLayout
    home/           Seções da Home (Hero, Benefits, Experience3D, ...)
    properties/     PropertyCard, FeaturedProperties, specs, favoritos
    tour/           Tour3DPreview + hotspots, planta, miniaturas, iframe externo
    forms/          PropertySearch, campos de busca
    ui/             Button, Badge, Logo, SmartImage, ...
    illustrations/  SceneArt (fallback vetorial de imagens)
  config/           Marca padrão, integrações, menu
  data/             MOCK DATA (modo V1: imóveis, tours, filtros, textos)
  tenant/           Imobiliária ativa: resolução por domínio, tema, store
  auth/             Sessão, papéis e guarda de rotas do painel
  services/         Camada de dados (modo duplo: catálogo local ou Supabase), leads
  lib/              analytics + eventSink, attribution, backend/supabase, entitlements, permissions, images
  hooks/ utils/ types/ routes/ pages/
supabase/
  migrations/       Schema + RLS (0001), superfície da API (0002), painel de imóveis (0003), contatos (0004), resultados (0005)
  seed.sql          Planos e tenant inicial
  seed_catalog.sql  Catálogo da Legalize (gerado por scripts/export-catalog.ts)
  tests/            Isolamento entre imobiliárias (PGlite)
```

## Pontos de integração

- **Supabase**: ver _Plataforma SaaS_ acima — `services/propertyService.ts` já escolhe entre catálogo local e banco.
- **Tour 3D**: ver a seção _Legalize 3D Experience_ abaixo.
- **Analytics / Meta Pixel**: `src/lib/analytics.ts` — todos os eventos (busca, WhatsApp, tour, lead) passam por `track()`,
  que já envia para `dataLayer`, `fbq` e `gtag` quando presentes.
- **WhatsApp**: `src/lib/whatsapp.ts` — número e mensagem da imobiliária ativa (`VITE_WHATSAPP_NUMBER` no modo V1).

## Legalize 3D Experience

Fluxo: **entrada** (`TourEntry` / `TourCtaCard`) → **modo imersivo** (`ImmersiveTour`, chunk carregado sob demanda).

- `useTourLauncher` abre o tour pela URL (`?tour=<cena>`): o "voltar" do celular fecha o tour, e links diretos
  (`/imovel/<slug>?tour=cozinha`) abrem no ambiente escolhido.
- Modo imersivo: topo (fechar, imóvel, ambiente, contador, tela cheia) · centro (renderizador) · base (ambientes,
  planta, anterior/próximo). Controles recolhem após 4s sem interação; fechar nunca some. Esc fecha o card e depois o tour.
- Planta: painel sincronizado no desktop; bottom sheet no mobile/tablet. Tocar em um cômodo navega para a cena.
- Hotspots: `navigation` (pílula com destino), `info` (ponto "+") e `feature` (destaque comercial dourado).
- Transição entre ambientes: a cena atual "avança" em direção ao ponto clicado enquanto a nova surge (desligada com
  `prefers-reduced-motion`).

### Dois modos (`src/types/tour.ts`)

| Modo       | `tourType`                     | Renderizador (`components/tour/renderers`)                  |
| ---------- | ------------------------------ | ----------------------------------------------------------- |
| `tour-360` | `mock`, `panorama`             | `PanoramaRenderer` (hoje: panorâmica plana arrastável)      |
| externo    | `matterport`, `kuula`, `iframe` | `EmbedRenderer` (iframe, só monta no modo imersivo)        |
| `model-3d` | `model` (+ `tour.model` GLB/GLTF) | `ModelRenderer` (chunk lazy; ponto de entrada da engine) |

Todos seguem `TourRendererProps`, então a interface imersiva não muda com a tecnologia.

- **360 real**: cenas com `panorama: { src, projection: 'equirectangular', initialPan }` e hotspots com
  `spherical: { yaw, pitch }`. Falta apenas um renderizador WebGL esférico com o mesmo contrato.
- **GLB/GLTF**: `tour.model: { format, url, poster, unitsPerMeter }`, cenas com `viewpoint: { position, target }` e
  hotspots com `point: [x, y, z]`. A engine (Three.js/React Three Fiber) entra em `ModelRenderer` sem pesar no resto.

### Eventos

`tour_entry_viewed`, `tour_started`, `tour_opened`, `tour_scene_changed` (`source`), `tour_hotspot_clicked` (`kind`),
`tour_floorplan_opened` (`surface`), `tour_fullscreen_entered`, `tour_completed`, `tour_closed`,
`property_tour_cta_clicked`, `property_whatsapp_clicked`, `property_schedule_clicked`, `filters_opened`.

Modelo 3D: `model3d_card_viewed`, `model3d_cta_clicked`, `model3d_started` (`source`), `model3d_loaded` (`duration_ms`, `download_ms`, `parse_ms`, `prepare_ms`, `draw_calls`, `triangles`),
`model3d_load_failed` (`reason`), `model3d_view_changed`, `model3d_plan_view`, `model3d_hotspot_clicked`,
`model3d_fullscreen_entered`, `model3d_fullscreen_exited`, `model3d_view_reset`, `model3d_rooms_opened`,
`model3d_closed`, `model3d_whatsapp_clicked`, `model3d_schedule_clicked`.

## Modelo 3D interativo (GLB)

Experiência diferente do tour 360: **"Explore o imóvel por todos os ângulos"**. Stack: `three` +
`@react-three/fiber` + `@react-three/drei`, isolados em um chunk carregado somente após o clique em
**Explorar modelo 3D** (a Home e a página do imóvel nunca baixam o GLB sozinhas).

- Fluxo: capa → fade → loader "LEGALIZE 3D EXPERIENCE · Preparando sua visita…" (progresso real em bytes) →
  primeiro quadro desenhado → fade do loader → pequena entrada de câmera (desligada com `prefers-reduced-motion`).
- Desktop: abre no próprio card (altura proporcional à tela) com **Tela cheia**. Celular/tablet (< 1024 px): abre
  direto em modo imersivo (100vw × 100dvh, sem header/CTA fixo); ao fechar, a página volta exatamente onde estava.
- Barra: **Visão geral · Planta · Ambientes · Tela cheia** + **Redefinir visão** (volta exatamente à composição inicial).
- Planta: vista superior de baixa perspectiva (FOV 16°), sem girar. Abre em **Terreno** (lote inteiro, sem cortes);
  os pavimentos (Térreo/Social/Superior) são cortes opcionais escolhidos pelo usuário.
- Ambientes: bottom sheet "Explore os ambientes" (Visão geral + viewpoints configurados).
- Transições: interpolação esférica em torno do alvo (~850 ms, easing suave); qualquer gesto interrompe a animação.
- Limites: não passa abaixo do horizonte, zoom entre 0,2× o raio e 1,8× a distância da visão geral, pan preso ao volume.
- CTA "Gostou do imóvel? · Agendar visita" discreto no canto (desktop) / compacto na base (celular); some durante gestos,
  com a lista de ambientes aberta e na planta (celular).
- Home: `Property3DShowcase` (vitrine com a capa do modelo, sem three.js). "Explorar modelo 3D" navega para o imóvel
  com `state.autoStart3D` (`autoStart.ts`) e o visualizador abre direto; o pedido é consumido na chegada, então
  recarregar ou voltar à página não reabre o modelo sozinho.
- Componentes: `src/components/three/` — `Property3DExperience` (capa → visualizador, sem three.js),
  `Property3DViewer` (chunk lazy), `Property3DCanvas`, `Property3DControls`, `Property3DHotspots`,
  `Property3DToolbar`, `Property3DLoader`, `Property3DErrorBoundary`, `Property3DFallback`.
- Carregamento: `loadModel.ts` baixa via `fetch` com progresso real e cancelamento; `prepareModel.ts` agrupa
  geometrias por material (2207 → 270 draw calls no modelo atual) e centraliza pelo bounding box.
- Câmera: `cameraGoals.ts` enquadra a composição a partir do volume configurado, da direção e da área livre da tela
  (descontando as barras), em perspectiva real — vale para paisagem e retrato.
- Performance: `dpr={[1, 1.5]}`, `frameloop="demand"` (sem giro automático: nada é desenhado com o modelo parado),
  sem sombras/pós-processamento, ambiente procedural (sem HDR para baixar), tone mapping Neutral, Canvas desmontado e
  memória da GPU liberada ao fechar. `model3d_loaded` informa `download_ms`, `parse_ms` e `prepare_ms`.

### Configurar / trocar o modelo de um imóvel

1. Coloque o arquivo em `public/models/<slug>/<arquivo>.glb` (ou use uma URL do Supabase Storage no futuro).
2. No imóvel (`src/data/properties.ts`):
   ```ts
   has3DModel: true,
   model3DUrl: '/models/<slug>/<arquivo>.glb',
   model3DPoster: '/models/<slug>/poster.webp',
   model3DConfig: meuModelo, // src/data/property3DConfig.ts
   ```
3. Em `src/data/property3DConfig.ts` (tudo centralizado por imóvel):
   - `presentation` — composição inicial: `focus` (volume da casa), `azimuth`, `elevation`, `fill`;
   - `planFocus` / `planLevels` — área da planta e cortes por pavimento;
   - `viewpoints` — `{ id, label, description, icon, cameraPosition, target, cutHeight? }`;
   - `hotspots`, `sizeBytes`, `minDistance`, `maxDistance`.

   Câmeras usam coordenadas **normalizadas pelo bounding box** (o helper `m()` converte metros da cena centralizada);
   hotspots usam coordenadas **originais do arquivo**, tiradas da geometria nomeada. Sem configuração, o modelo abre
   enquadrado automaticamente.

## Mobile

- Busca: no celular, "Onde você quer morar?" + filtros em bottom sheet (contagem ao vivo); tablet/desktop mantêm o formulário completo.
- CTA fixo (`MobileStickyCTA`): some com camadas abertas (tour, filtros, menu), teclado ativo e enquanto a busca do hero
  está visível; páginas podem trocar as ações (`setStickyActions`) — no imóvel: WhatsApp + Agendar visita.
- Camadas (`useModal` + `lib/uiStore`): Esc fecha só a do topo, foco preso e devolvido, scroll travado.
- Campos com fonte ≥ 16px abaixo de `lg` (sem zoom automático no iOS) e alvos de toque ≥ 44px.

## Imagens

URLs de imagem são montadas em `src/lib/images.ts`:

- `unsplash(id, largura)` — fotos de demonstração atuais;
- `storageImage('pasta/arquivo.jpg', { width })` — Supabase Storage (retorna vazio enquanto não configurado);
- `resizeImage(src, largura)` — variação de largura respeitando o provedor (usado nas miniaturas do tour);
- `buildSrcSet(src)` — usado pelo `SmartImage` quando recebe `sizes`, para o celular não baixar fotos de 2000px.

O `SmartImage` exibe a ilustração arquitetônica (`SceneArt`) enquanto a foto carrega, se ela falhar ou se a URL
estiver vazia — a experiência não depende do Unsplash estar disponível. Migrar para o Supabase Storage é trocar as
chamadas `unsplash(...)` por `storageImage(...)` nos dados, sem alterar componentes.

## Páginas da Impulsigo no app (P0 — branch `claude/impulsigo-experiencia-p0`)

- `/inicio` (empresa) e `/corretores` (Impulsigo Corretor) são páginas React (`src/pages/impulsigo`, `src/marketing`).
  Não passam pela resolução de imobiliária (`PLATFORM_PATHS` em `TenantProvider`).
- Personalizador "Veja como seria o seu site" (`src/marketing/corretor/SiteBuilder.tsx`): usa o mesmo topo do site
  publicado (`src/broker/BrokerHeroView.tsx`, modelos signature/modern/essential). Nada sai do navegador.
- Contato comercial: `src/marketing/contract.ts` (RPC `submit_lead` na conta da Impulsigo). Não cria conta nem cobra.
- Planos e Programa Fundadores: `src/marketing/offer.ts` (`FOUNDERS_OFFER.enabled = false`; prévia com `?previa=fundadores`).
- `npm run build` também gera `dist/impulsigo.html` (Open Graph da Impulsigo), servido em `/inicio` e `/corretores`.
- Auditoria com capturas antes/depois, gravações e relatório: `auditoria-impulsigo/`.

## Mobile-first e painel como app (branch `claude/impulsigo-mobile-auditoria`)

- Páginas comerciais: topo enxuto no celular, barra inferior de conversão em `/corretores` (`MobileCta`), carrossel no lugar da narrativa por rolagem em telas de toque, formulário reduzido e campos de 16 px.
- "Primeiro quadro": `npm run build` injeta em `dist/impulsigo*.html` o topo já desenhado (`scripts/impulsigo-shell/*.html`). Depois de mudar o topo de `/inicio` ou `/corretores`, gere de novo com `npm run build && npx vite preview --port 4173` e `python3 scripts/impulsigo-shell.py http://localhost:4173`; depois rode `npm run build` outra vez.
- Painel: barra inferior Início · Imóveis · CRM · Agenda · Mais; nova tela `/dashboard/agenda` (compromissos com data usam `crm_tasks`, migration 0014).
- PWA do painel: `public/manifest.webmanifest`, `public/pwa/*`, `public/sw.js` (escopo `/dashboard`; só arquivos públicos do build vão para o cache). Ligado em `src/pwa/install.ts`, só nas telas do painel.
- Auditoria: `auditoria-impulsigo/mobile/RELATORIO.md` (gravações e relatórios HTML do Lighthouse ficam no ZIP entregue).

## Refinamento de UX, navegação e performance (branch `claude/impulsigo-refinamento-ux`)

- `/inicio` e `/corretores` agora têm um pacote próprio e menor: `impulsigo.html` → `src/impulsigo-app/main.tsx` (config `vite.impulsigo.config.ts`). `npm run build` roda os dois builds no mesmo `dist` e `scripts/impulsigo-html.mjs` gera `dist/impulsigo.html` e `dist/impulsigo-corretores.html` (fontes pré-carregadas + primeiro quadro). O resto do app continua no `index.html`.
- Navegação por seções: `src/marketing/sectionNav.ts` (`goToSection`: monta o resto da página, rola compensando o cabeçalho, grava `#âncora`, leva o foco ao título e realinha se algo acima carregar depois), `useScrollSpy.ts` (item ativo no cabeçalho e "Você está aqui" no menu do celular) e `usePauseOffscreen.ts` (animações contínuas param fora da tela).
- `/corretores` segue a ordem: início, por que ter, soluções, como funciona (demonstração em 3 níveis; no celular o painel só carrega quando pedido), personalizar (5 etapas, Editar/Ver prévia no celular), diferenciais, planos (o que inclui + comparação sob demanda), como contratar, dúvidas, formulário.
- Condições comerciais ficam em `src/marketing/offer.ts`. `COMMERCIAL_WHATSAPP` está vazio de propósito: o botão de WhatsApp comercial só aparece quando o número oficial for definido.
- Auditoria: `auditoria-impulsigo/refinamento/RELATORIO.md`.

## Planos do corretor, limites e diferenciais (Fases 1 e 2 — branch `claude/impulsigo-comercial-fase2`)

- Planos: Presença Pro (R$ 69,90, 50 imóveis, 20 fotos/imóvel) e Premium (R$ 119,90, 150 imóveis, 30 fotos, 3 vídeos), implantação gratuita.
  Fonte única: `src/lib/entitlements.ts` (painel) + `supabase/migrations/0015_planos_comerciais.sql` (banco); `src/__tests__/plans.test.ts` confere que batem com `src/marketing/offer.ts`.
- Limites validados no banco: trigger `property_media_plan` (fotos e vídeos) e `enforce_property_plan` (imóveis).
- Fotos: 1920 px, WebP com qualidade adaptativa (~150–300 KB) e miniatura de 640 px para os cards (`src/dashboard/mediaApi.ts`).
- Cartão de visita digital: `/corretor/:slug/cartao` (vCard, compartilhar, QR). QR Code por imóvel (Premium) no editor do imóvel. Vídeos do YouTube/Vimeo (Premium, migration 0016).
- QR gerado no navegador (`src/lib/qr.ts`, biblioteca `uqr` carregada sob demanda).
- Publicação, backup, reversão e projeção de custos: `docs/PUBLICACAO-PLANOS-CORRETOR.md`.
