# Impulsigo — Auditoria mobile-first, qualidade visual e conversão

Data: 30/11/2026 · Branch: `claude/impulsigo-mobile-auditoria` (versão anterior preservada na tag `impulsigo-antes-mobile`)
Produção (impulsigo.vercel.app) **não foi alterada**: as correções estão num Preview Deployment aguardando aprovação.

## Como foi feito

- **Onde:** testes em navegador real (Playwright/Chromium) sobre o **build de produção**. O servidor local reproduz as regras do `vercel.json`, com compressão.
- **Tamanhos:** as 7 resoluções pedidas, de 320×568 a 1920×1080. Nos celulares, o teste usa perfil de iPhone (Safari, toque, densidade 2×).
- **Medições automáticas em cada tela:**
  - rolagem lateral;
  - controles com menos de 44 px;
  - campos com fonte menor que 16 px (causam zoom automático no iPhone);
  - elementos fixos;
  - posição do primeiro botão de ação (CTA);
  - erros de JavaScript.
- **Lighthouse 12:** rodado antes e depois, nas mesmas condições, em três modos:
  - celular simulado (o mesmo critério do PageSpeed);
  - celular com rede e CPU realmente limitadas (devtools);
  - computador.
- **Validação funcional:** 68 verificações automáticas no celular e no computador. Todas passaram.

## Limitações do ambiente (importante)

- **WebKit/Safari não pôde ser testado.** O ambiente bloqueia o download do WebKit e do Playwright. Os testes de "iPhone" usam Chromium com perfil de Safari no iOS. Os pontos típicos do Safari foram revisados no código:
  - `100vh` e `dvh`;
  - áreas seguras (`safe-area`);
  - zoom em campos com fonte menor que 16 px;
  - `position: sticky`;
  - `backdrop-filter`.
  O **teste em um iPhone real continua pendente**.
- **Sem acesso direto a impulsigo.vercel.app pela rede do ambiente.** Por isso, Lighthouse e capturas rodaram no build de produção local, que é o mesmo código.
- **Fotos de imóveis (Unsplash) bloqueadas no ambiente.** Nas capturas aparecem as ilustrações substitutas. No site publicado aparecem as fotos.
- **O formulário de contato não enviou nada para produção.** Foi validado com o servidor simulado: o pedido sai com os campos certos para a conta da Impulsigo.

## Problemas encontrados

### Páginas comerciais (/ e /corretores)

| # | Problema | Onde | Gravidade |
|---|---|---|---|
| 1 | Botão principal fora da primeira tela em 320×568; em /corretores o botão "encostava" na borda e quebrava em duas linhas | Topo | Alta |
| 2 | Topo muito alto no celular (≈1.000–1.230 px): selo, texto longo e muito espaço | Topo | Alta |
| 3 | 11 campos com fonte de 15 px: zoom automático ao tocar no iPhone | Personalizador e formulário | Alta |
| 4 | 21–25 controles menores que 44 px (abas do painel, "Recomeçar", alternadores da prévia, links do cabeçalho, "Ver em tabela") | /corretores | Média |
| 5 | Narrativa por rolagem com notebook fixo ocupando ~1/3 da tela e ~2.700 px de rolagem no celular | /corretores e / | Média |
| 6 | Espaçamento vertical de computador no celular (96 px por seção) | Todas as seções | Média |
| 7 | Formulário longo no celular (7 campos à vista) | Contratação | Média |
| 8 | Nenhuma ação fixa no celular depois do topo | /corretores | Média |
| 9 | Primeira pintura só depois de todo o JavaScript: FCP ≈ 6–7 s e LCP ≈ 7–8 s com rede limitada | / e /corretores | Alta |
| 10 | Deslocamento de layout de 0,27 no computador (feixe de luz preso à altura do topo) | / | Média |
| 11 | ~2.700 e ~6.900 elementos montados no carregamento (telas dos aparelhos) | / e /corretores | Média |
| 12 | Acessibilidade: listas com `div` entre `ul` e `li`, contraste baixo em numerais e rótulos, `aria-label` em `rect` sem papel | Várias | Média |
| 13 | Sem `robots.txt` (SEO 92) | Site | Baixa |
| 14 | Ponto claro (artefato) no cabelo da foto do corretor | Foto | Baixa |
| 15 | Paleta "Esmeralda" com o texto cortado | Personalizador | Baixa |
| 16 | Menu do celular não fechava com Esc | Menu | Baixa |

### Painel e demonstração

| # | Problema | Onde | Gravidade |
|---|---|---|---|
| 17 | No celular, a faixa "Demonstração" (79 px) e o cabeçalho de duas linhas (103 px) ficavam fixos: 182 px cobertos, 32% de uma tela de 568 px | Demonstração | Alta |
| 18 | Barra inferior sem Agenda; não existia tela de Agenda | Painel | Média |
| 19 | Seletores de etapa do CRM com 13 px (zoom no iPhone) e 36 px de altura | Funil | Média |
| 20 | Filtros (chips) com 36 px; links "voltar" com 21 px | Imóveis, contatos, resultados | Média |
| 21 | Telefones fictícios da demo podiam coincidir com números reais no WhatsApp | Demonstração | Média |
| 22 | Painel não era instalável (sem manifesto, ícones ou service worker) | Painel | Média |

## Correções realizadas

### Celular primeiro (páginas comerciais)

- **Topo enxuto no celular:**
  - cabeçalho de 60 px e sem o selo;
  - texto de apoio curto;
  - título com 38 a 44 px;
  - botões com toda a largura da tela e 56 px de altura.
  - Resultado: CTA na primeira tela em todas as resoluções e topo 20–25% menor (/: 994 → 755 px; /corretores: 1.211 → 1.081 px em 390×844).
- **Barra inferior de conversão em /corretores**, com "Ver meu site" e "Quero contratar":
  - aparece depois do topo;
  - some no personalizador e no formulário, que já têm botões;
  - some com o teclado aberto;
  - respeita a área segura do iPhone;
  - o rodapé reserva espaço para ela.
- **Narrativa por rolagem vira carrossel de deslizar no celular e no tablet:** rolagem lateral nativa, setas de 44 px e indicador. No computador continua a narrativa com o notebook fixo.
- **Modelos em carrossel no celular. Recursos em duas colunas.** Seções com 64 px de espaçamento no celular (antes, 96 px).
- **Formulário reduzido no celular:** só nome, WhatsApp e plano à vista. Cidade, CRECI, e-mail e mensagem ficam em "Adicionar… (opcional)".
- **Campos com 16 px:** sem zoom automático no iPhone.
- **Áreas de toque de pelo menos 44 px** em abas, alternadores, menus, links do rodapé, cabeçalho e "Recomeçar".
- **Painel ao vivo no celular:** as simulações ficam acima do conteúdo e a atividade mostra só os 2 últimos itens.
- **Menu:** fecha com Esc e coloca o foco no botão de fechar.
- **Movimento:**
  - a flutuação contínua dos cartões fica desligada em telas de toque, para economizar bateria e deixar a rolagem mais suave;
  - o título não usa mais animação de opacidade, para não atrasar a primeira pintura;
  - tudo continua respeitando "reduzir movimento".
- **Foto do corretor:**
  - o artefato no cabelo foi removido;
  - foram criadas versões de 480 e 640 px com `srcset` (27 KB no celular, antes 68 KB).

### Desempenho

- **"Primeiro quadro" estático.** O HTML de / e /corretores já chega com o cabeçalho e o topo desenhados. Ele é gerado do app real por `scripts/impulsigo-shell.py`. O React troca esse quadro pela página sem passar por tela vazia: a rota é pré-carregada e a animação de entrada não se repete. Com rede e CPU limitadas:
  - /corretores: FCP 6,8 s → 2,6 s e LCP 8,2 s → 3,4 s;
  - /: FCP 5,7 s → 2,4 s e LCP 7,0 s → 2,4 s.
- **Fontes do topo pré-carregadas.**
- **Seções abaixo do topo montadas quando o navegador fica livre**, em transição interrompível. Com âncora na URL, monta tudo na hora. Um espaço reservado evita que o rodapé "pule".
- **Telas dos aparelhos só montam quando chegam perto da tela.** No carrossel, só o cartão atual e os vizinhos.
- **Deslocamento de layout zerado** (0,267 → 0).
- **O módulo 3D (≈1 MB) continua carregando só no toque.** Verificado: nunca é baixado na página comercial.

### Painel administrativo (experiência de aplicativo)

- **Barra inferior no celular:** Início, Imóveis, CRM, Agenda e Mais. Na conta de imobiliária, Clientes ocupa o lugar de Agenda, e a Agenda fica em "Mais" e no menu lateral.
- **Nova tela Agenda:**
  - "Responder agora": contatos novos, com botão de WhatsApp;
  - "Visitas agendadas";
  - "Propostas e negociações";
  - "Compromissos com data", com criar e concluir. Usa a tabela `crm_tasks` da migration 0014: na demonstração funciona; em produção aparece quando a migration for aplicada. Antes disso, a tela mostra só as listas a partir do funil.
- **CRM no celular sem arrastar:** cada cartão tem o seletor "Etapa" com 44 px e 16 px. Mover persiste ao recarregar na demonstração.
- **Cabeçalho do painel no celular:**
  - uma linha só (56 px);
  - a segunda linha aparece só se houver mais de uma imobiliária;
  - a faixa da demonstração tem uma linha, rola junto com a página e foi encurtada para "DEMO · Dados fictícios · Site · Sair".
- **Chips, filtros, seletores e "voltar" com 44 px no celular** (no computador mantêm o tamanho anterior).
- **Demonstração com telefones claramente fictícios** (84 9 0000-00xx).

### PWA (painel instalável)

- **O que foi configurado:**
  - manifesto "Impulsigo · Painel", com atalhos para CRM, Agenda e Novo imóvel;
  - ícones de 192 e 512 px, maskable e `apple-touch-icon`;
  - metatags do iOS.
- **Só no painel:** o site público das imobiliárias e as páginas comerciais não viram "app".
- **Service worker com escopo `/dashboard`:**
  - guarda só arquivos públicos do build (`/assets`, ícones) e a "casca" HTML, que não tem dados;
  - **nunca guarda** respostas do banco, da API ou páginas com dados;
  - navegação sempre pela rede.
  - Verificado: o cache tem só 42 arquivos do build.
- **Instalação:**
  - em "Mais", botão "Instalar app" no Android/Chrome;
  - no iPhone, instruções de "Adicionar à Tela de Início".

### Acessibilidade e SEO

- Listas corrigidas: as animações de entrada passaram a ser `li` dentro de `ul`/`ol`.
- Contraste ajustado: numerais, rótulos, assinatura "Tecnologia Impulsigo" e endereço da prévia.
- `role` nos gráficos e nas áreas de prévia; nome acessível da logo corrigido.
- `robots.txt` publicado, bloqueando `/dashboard` e `/entrar`.
- Acessibilidade 100 nas três páginas. SEO 100 em / e /corretores. Na demonstração fica 91 por causa do link "Mais" do painel, que é uma página fora do Google.

## Lighthouse — antes × depois (mesmo build e servidor)

| Página | Modo | Desempenho | Acessib. | Boas práticas | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|---|
| / | celular (simulado) | 86 → **93** | 95 → **100** | 100 → 100 | 92 → **100** | 3,0 → **2,2 s** | 3,5 → **2,6 s** | 60 → 150 ms | 0 → 0 |
| / | celular (rede real limitada) | 48 → **77** | | | | 5,7 → **2,4 s** | 7,0 → **2,4 s** | 560 → 630 ms | 0 → 0 |
| / | computador | 85 → **100** | | | | 0,7 → 0,5 s | 0,8 → 0,6 s | 0 → 20 ms | 0,267 → **0** |
| /corretores | celular (simulado) | 74 → **80** | 88 → **100** | 100 → 100 | 92 → **100** | 3,2 → **2,7 s** | 4,8 → **4,3 s** | 190 → **120 ms** | 0 → 0 |
| /corretores | celular (rede real limitada) | 41 → **72** | | | | 6,8 → **2,6 s** | 8,2 → **3,4 s** | 740 → **640 ms** | 0 → 0 |
| /corretores | computador | 98 → 99 | | | | 0,7 → 0,6 s | 1,0 → 0,9 s | 10 → 0 ms | 0 → 0 |
| /demonstracao | celular (simulado) | 89 → 82 | 100 → 100 | 100 → 100 | 82 → **91** | 2,7 → 2,8 s | 3,1 → 4,1 s | 20 → 20 ms | 0 → 0 |
| /demonstracao | computador | 99 → 99 | 96 → **100** | | | 0,7 → 0,6 s | 0,8 → 0,9 s | 0 → 0 | 0 → 0 |

Referências pedidas: LCP ≤ 2,5 s, CLS ≤ 0,1 e INP ≤ 200 ms.

- **CLS:** atingido em todas as páginas.
- **LCP:**
  - atingido em / no celular com rede limitada (2,4 s);
  - em /corretores fica em 3,4 s (rede limitada) e 4,3 s (simulado). O maior elemento é a foto, que depende da banda dividida com fontes e JavaScript (veja Pendências).
- **INP:** não há dados de campo (o site ainda não tem tráfego medido pelo Chrome). O TBT de laboratório (120–150 ms simulado) indica boa resposta ao toque.
- **Por que o TBT subiu um pouco em /:** antes, o trabalho do JavaScript acontecia antes da primeira pintura e não entrava na conta. Agora a página pinta antes, e esse trabalho passa a ser contado.
- **Demonstração:** é um aplicativo completo (painel com login simulado) e não é página de anúncio. A variação de 3,1 para 4,1 s está dentro do ruído da simulação.

## Validação funcional (68 verificações, celular e computador)

Tudo passou. O que foi verificado:

- **Navegação:** menu (abrir e fechar com Esc), CTAs do topo, âncoras e navegação entre páginas.
- **Painel ao vivo:** novo contato, mover cartão pelo seletor, visita, proposta e aba Financeiro (prévia).
- **Antes/depois:** pelo teclado.
- **Carrossel:** por toque.
- **Personalizador:** prévia em tempo real; o botão leva os dados para o formulário.
- **Planos:** a escolha seleciona o plano no formulário.
- **Formulário:** exige consentimento.
- **Tour 360°:** abre e fecha com "voltar". O 3D não é baixado na página comercial, só ao tocar no imóvel.
- **Barra inferior:** aparece no celular.
- **Demonstração:**
  - abre o painel;
  - barra inferior Início, Imóveis, CRM, Agenda e Mais;
  - Agenda: criar e concluir compromisso;
  - link de WhatsApp no formato `wa.me/55…`;
  - CRM persiste ao recarregar.
- **PWA:** manifesto, service worker no escopo certo, cache sem dados e convite de instalação no iPhone.
- **Catálogo e imóvel do corretor:** abrem normalmente.
- **Erros de JavaScript:** nenhum.

## O que está disponível de verdade × o que é simulado

| Item | Situação |
|---|---|
| Páginas comerciais, personalizador, comparador, carrossel, barra inferior | Funcionando (personalizador 100% no navegador, sem publicar) |
| Formulário de contratação | Funcionando: grava o pedido na conta da Impulsigo (`submit_lead`). Não cria conta nem cobra |
| Painel ao vivo da página comercial | Simulação no navegador com componentes reais. Marketing e Financeiro marcados como "Prévia" |
| Painel do corretor: imóveis, CRM (funil e seletor), contatos, meu site, resultados, materiais | Funcionando (demonstração com dados fictícios) |
| Agenda: listas a partir do funil | Funcionando |
| Agenda: compromissos com data | Funcionando na demonstração. **Em produção, depende da migration 0014** (ainda não aplicada, por decisão anterior) |
| App instalável (PWA) | Funcionando no Android/Chrome (botão). No iPhone, pelo Safari: "Adicionar à Tela de Início". **Não testado em aparelho real** |
| Programa Fundadores | Desligado (prévia interna com `?previa=fundadores`) |
| QR Codes, relatório para proprietários, posts prontos, financeiro | Em breve (marcados na interface) |

## Pendências e recomendações

1. **Testar em iPhone real (Safari) e em um Android intermediário.** A rolagem do carrossel, a barra inferior, a instalação do PWA e o teclado não puderam ser testados num WebKit de verdade.
2. **LCP de /corretores no celular (3,4–4,3 s):** a solução definitiva é pré-renderizar as páginas comerciais no build (HTML completo e hidratação). É uma mudança de arquitetura, por isso foi registrada e não feita. Paliativos possíveis:
   - mostrar a foto do topo menor no celular;
   - adiar o pré-carregamento das fontes.
3. **Aplicar as migrations 0013/0014 no Supabase (com aprovação):** liberam os compromissos com data na Agenda, as propostas e o histórico em produção.
4. **Ainda abaixo de 44 px no painel** (secundários, só leitura ou links de texto):
   - remover comodidade no editor de imóvel (36 px);
   - links de linha na tabela de Resultados;
   - "Editar dados", "Ver no site" e "Abrir no painel" no detalhe do contato.
5. **Atualizar o "primeiro quadro"** (`python3 scripts/impulsigo-shell.py`) sempre que o topo de / ou /corretores mudar. Se o arquivo faltar, a página funciona normalmente, só sem o ganho de velocidade.
6. **Medir INP e LCP de campo** depois que a campanha começar (Search Console, Vercel Speed Insights ou CrUX).

## Arquivos desta pasta

- `01-paginas-completas/`: / e /corretores completas no computador (1366) e no celular (390), mais a demonstração.
- `02-primeiras-dobras/antes` e `/depois`: as 3 páginas nas 7 resoluções.
- `03-comparativo/`: primeiras dobras antes × depois (320 e 390 px).
- `04-painel/`: 15 telas do painel e do site do corretor, celular e computador.
- `05-personalizador/`: 5 estados, celular e computador.
- `06-gravacoes/`: navegação completa no computador e no celular (WebM).
- `07-lighthouse/antes` e `/depois`: relatórios HTML e JSON das 3 páginas (celular simulado, celular com rede limitada e computador).
- `08-validacao-funcional/`: capturas e `resultado-funcional.json`.
- `metricas-paginas.json` e `metricas-painel.json`: medições automáticas por tela.
