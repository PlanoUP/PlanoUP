# Impulsigo — Refinamento premium de UX, navegação e performance

Branch `claude/impulsigo-refinamento-ux`. A versão anterior está guardada na tag `impulsigo-antes-refinamento` e continua publicada em impulsigo.vercel.app. Esta rodada não alterou a produção.
Páginas avaliadas: `/inicio` (Impulsigo) e `/corretores` (Impulsigo Corretor). O painel de demonstração (`/demonstracao`) foi testado, mas não mudou nesta rodada.

## 1. Como foi a auditoria

- Percorri as páginas como um corretor que chega pela primeira vez, nos dois perfis:
  - **explorador**: rola tudo e mexe nas demonstrações;
  - **objetivo**: quer preço, o que recebe e como contratar.
- Testei com Playwright (Chromium) em 7 tamanhos: 320×568, 360×800, 390×844, 430×932, 768×1024, 1366×768 e 1920×1080. Também testei teclado, toque, rede lenta (150 ms de latência, 1,6 Mbps) e CPU 4× mais lenta.
- O teste funcional automatizado tem **82 verificações, e todas passaram (82/82)**. Elas cobrem:
  - menu, âncoras, scroll spy, foco e teclado;
  - demonstração em 3 níveis e personalizador em etapas;
  - planos, formulário e barra inferior;
  - painel, PWA e 3D sob demanda;
  - ausência de erros de JavaScript.
- Os formulários foram preenchidos só localmente. **Nenhum envio foi feito para a produção.**

## 2. Problemas encontrados (antes)

| # | Problema | Onde |
|---|---|---|
| 1 | Cabeçalho com links que levavam para outras páginas ("Impulsigo Corretor", "Imobiliárias") e sem âncoras das seções. Não havia como saber em que parte da página você estava. | /corretores, desktop |
| 2 | Menu do celular era uma lista simples, sem agrupamento e sem indicar a seção atual. | celular |
| 3 | Ao clicar numa âncora, seções carregadas depois mudavam a altura da página e o destino "escapava" (até 166 px). | desktop, vindo de /inicio |
| 4 | O título da seção ficava escondido atrás do cabeçalho fixo. O foco não acompanhava a navegação (teclado e leitor de tela). | todas |
| 5 | Ordem da página não respondia às perguntas do corretor: preço e "como contratar" vinham tarde; "O que já vem na plataforma" repetia Soluções e Planos. | /corretores |
| 6 | Planos sem detalhe: o que a implantação inclui, serviços adicionais, condições, suporte e comparação item a item. | /corretores |
| 7 | "Como contratar" com 7 etapas longas (1,8 tela no celular). | celular |
| 8 | O painel interativo carregava sempre, inclusive no celular, mesmo para quem não ia usar. | celular |
| 9 | O personalizador no celular exigia rolar entre formulário e prévia. Não havia como alternar entre editar e ver. | celular |
| 10 | A barra inferior "Ver planos / Quero contratar" cobria os botões do personalizador e dos planos. O código tentava escondê-la, mas procurava as seções antes de elas existirem. | celular |
| 11 | Botões de sugestão do personalizador com 34 px de altura (alvo de toque pequeno). | celular |
| 12 | Animações contínuas (flutuar, pulso, feixe) rodavam mesmo fora da tela. | todas |
| 13 | `/inicio` e `/corretores` baixavam o mesmo pacote do painel inteiro (195 KB de JS em /corretores). | todas |
| 14 | LCP de /corretores no celular em 4,0 s (mediana do Lighthouse simulado). | celular |

## 3. O que foi feito

### Navegação
- **Cabeçalho inteligente (desktop):**
  - âncoras Início, Soluções, Demonstração, Personalizar, Planos e Dúvidas;
  - rolagem suave (instantânea com "reduzir movimento");
  - compensação do cabeçalho (`scroll-margin-top`) e scroll spy com sublinhado no item ativo (`aria-current`);
  - a URL recebe `#âncora`, que pode ser compartilhada;
  - foco vai para o título da seção; o teclado funciona do "Pular para o conteúdo" até o CTA;
  - o CTA principal "Quero contratar" fica sempre visível.
- **Menu do celular:**
  - abre como folha animada e agrupa por interesse: **Conhecer**, **Experimentar** e **Decidir**;
  - marca "Você está aqui" e fecha ao escolher, com Esc ou ao tocar fora;
  - mostra "Outras páginas" separadas e o CTA fixo no rodapé do menu;
  - respeita as áreas seguras do iPhone (notch e barra).
- **Atalhos no topo de /corretores** (Soluções, Painel e Dúvidas) para o perfil objetivo.
- **Âncoras robustas:** se uma seção acima do destino terminar de carregar depois, a página realinha o destino por alguns segundos e para assim que a pessoa rola por conta própria.
- **Barra inferior do celular:** aparece depois do topo e some no personalizador, nos planos, no formulário e com o teclado aberto, para não cobrir nada.

### Arquitetura da informação (/corretores)
Ordem nova, numerada nos rótulos das seções:

| Seção da spec | Na página |
|---|---|
| 01 O que é | Topo, com CTAs "Veja como seria o seu site" e "Ver planos e preços" |
| 02 Por que preciso | Dores + antes/depois |
| 03 O que vou receber | Soluções: cada momento agora diz **em qual plano** está |
| 04 Como funciona | Demonstração em 3 níveis (abaixo) |
| 05 Como ficaria para mim | Personalizador em 5 etapas |
| 06 Por que a Impulsigo | Diferenciais (6 pontos objetivos), três estilos e tour 360° |
| 07 Quanto custa | Planos + o que inclui + comparação item a item |
| 08 Como contratar | 5 passos, sem prazo (não há prazo comercial definido) |
| 09 Dúvidas | FAQ agrupada: domínio, hospedagem, personalização, cadastro, suporte, mensalidade, cancelamento, celular, implantação, atualizações e dados |
| 10 Conversão final | Formulário |

**Valores e condições não foram alterados:**
- Presença Pro: R$ 99/mês + R$ 990 de implantação.
- Premium: R$ 249/mês + R$ 2.490 de implantação.
- Os itens "Relatório para proprietários" e "QR Codes rastreáveis" seguem marcados **EM BREVE**.

Onde a condição ainda não está definida (domínio incluso, prazo, cancelamento), o texto diz que ela é definida na proposta ou no contrato. Nada foi inventado.

### Demonstração em 3 níveis
1. **Entender em 20 segundos:** 4 cartões do fluxo (cliente encontra → contato cai no painel → proposta → resultados).
2. **Mexer no painel:**
   - no computador, carrega quando a seção se aproxima;
   - no celular, só carrega ao tocar em "Explorar o painel aqui";
   - `#painel` na URL abre direto.
3. **Demonstração completa:** link para `/demonstracao`, o app inteiro com dados fictícios.

### Personalizador
- 5 etapas: 1 Identificação, 2 Foto e identidade, 3 Estilo e cores, 4 Pré-visualização, 5 Solicitação. Há barra de progresso e atalho direto para cada etapa.
- No celular:
  - alternância fixa **Editar / Ver prévia**;
  - miniatura "Prévia ao vivo" dentro do formulário;
  - campos opcionais recolhidos em "mais opções".
- A etapa 5 resume o pedido e leva ao formulário já preenchido.
- Os dados ficam no navegador: nada é publicado, e a foto não sai do aparelho.

### Movimento: classificação das animações

| Tipo | Animações | Comportamento |
|---|---|---|
| Entrada (uma vez) | `ipg-rise`, `ipg-lift`, `Reveal` ao rolar | Mantidas no celular; o topo não repete a entrada quando o primeiro quadro já veio pronto |
| Narrativa | Soluções com rolagem fixa (desktop) / carrossel (toque) | Mantida; o celular usa o carrossel por toque |
| Decorativa contínua | `ipg-float`, `ipg-beam` | **Pausam fora da tela**. No celular, a flutuação voltou mais curta (5 px) em vez de ficar desligada |
| Atenção / status | `ipg-pulse` (selo "novo contato") | Pausa fora da tela |
| Resposta à ação | `ipg-pop`, folha do menu, troca de etapa | Mantidas (curtas) |

Com "reduzir movimento", todas são desligadas e a rolagem fica instantânea. Nada foi desligado indiscriminadamente no celular.

### Performance
- `/inicio` e `/corretores` ganharam um **pacote próprio**, separado do painel. Ele tem React e o roteador num bloco, ícones em outro, e as seções abaixo do topo são carregadas sob demanda.
- As fontes latinas são pré-carregadas com `font-display: block`. Isso corrigiu um LCP contado duas vezes (o título pintado com a fonte reserva e depois com a definitiva) e manteve o CLS em 0.
- O "primeiro quadro" estático foi regerado com o topo novo.

## 4. O que foi preservado
- O visual da versão publicada: cores, tipografia, fotos, personagem demonstrativo identificado, antes/depois, três estilos, tour 360° e o 3D que só carrega ao tocar.
- Formulário com consentimento e RPC `submit_lead`.
- Demonstração com dados fictícios, só no navegador.
- Painel, PWA e barra inferior do painel.
- Os 71 testes unitários e os 68 testes de banco (PGlite) passam.
- Migrations 0013/0014 **continuam só locais** (não foram aplicadas no Supabase).

## 5. O que foi simplificado ou removido (e por quê)

| Antes | Depois | Justificativa |
|---|---|---|
| Seção "O que já vem na plataforma" (grade de recursos) | Removida | Repetia Soluções (agora com o plano de cada item) e a lista dos Planos. Nenhuma informação se perdeu. |
| "Como contratar" em 7 etapas | 5 passos | Mesmo conteúdo, agrupado: 1,8 → 1,3 tela no celular |
| Painel sempre carregado | Sob demanda no celular | Quem só quer entender já tem o nível 1; quem quer testar toca uma vez |
| Links para outras páginas no cabeçalho | Movidos para "Outras páginas" no menu | O cabeçalho passa a navegar na página atual, que é o que o corretor procura |

Altura de /corretores no celular (390 px): **19,6 → 18,5 telas**, mesmo com mais informação (planos detalhados e FAQ completa). Os planos ocupam 2,5 telas porque agora trazem o que a implantação inclui e as condições. O conteúdo é necessário e foi mantido compacto.

## 6. Performance: antes × depois

"Antes" é o build publicado hoje e "depois" é esta branch. Os dois foram servidos localmente do mesmo jeito: gzip e as mesmas regras do Vercel.

### Lighthouse celular (simulado, o mesmo método do PageSpeed): mediana de 3 rodadas

| Página | Performance | LCP | TBT | FCP |
|---|---|---|---|---|
| /corretores antes | 76 (88/75/76) | 4,0 s | 295 ms | 2,6 s |
| /corretores depois | **89** (90/89/89) | **3,0 s** | 212 ms | 2,1 s |
| /inicio antes | 91 (91/91/81) | 2,7 s | 204 ms | 2,2 s |
| /inicio depois | **92** (92/87/92) | **2,2 s** | 295 ms | 1,7 s |

### Lighthouse: uma rodada por modo (build final)

| Página | Celular simulado | Celular com rede/CPU realmente limitadas | Desktop |
|---|---|---|---|
| /inicio | 92 · LCP 2,2 s · CLS 0 | 91 · LCP 2,5 s · CLS 0 | **100** · LCP 0,5 s |
| /corretores | 92 · LCP 3,0 s · CLS 0 | 90 · LCP 2,6 s · CLS 0 | **100** · LCP 0,8 s |
| /demonstracao (não mudou) | 85 · LCP 3,8 s | 61 · LCP 6,7 s | 99 |

Acessibilidade, boas práticas e SEO ficaram em 100 em /inicio e /corretores, antes e depois.

### Peso da página (Lighthouse, celular)

| Página | Total | JS transferido | Requisições |
|---|---|---|---|
| /corretores antes | 425 KB | 195 KB | 72 |
| /corretores depois | **398 KB** | **168 KB** | **55** |
| /inicio antes | 362 KB | 173 KB | 65 |
| /inicio depois | **333 KB** | **144 KB** | **51** |

### Medição com Playwright (rede lenta + CPU 4×, /corretores)
- O LCP (foto do Lucas) acontece em **1,6 s depois** contra 1,9 s antes. CLS 0.
- Latência de interação (Event Timing, CPU 4×, laboratório):

| Interação | Depois |
|---|---|
| Abrir o menu | 140–176 ms nas repetições (240 ms na primeira) |
| Digitar no personalizador | 152 ms |
| Ver a prévia | 160 ms |
| Abrir a comparação dos planos | 136 ms |
| Âncora do topo | 208 ms |

  Antes, abrir o menu levava 136–224 ms. Quase todo o tempo é de pintura, não de JavaScript.

### Metas

| Meta | Situação |
|---|---|
| Desktop ≥ 95 | ✅ 100 nas duas páginas |
| Celular ≥ 90 | ✅ /inicio. /corretores ficou em **89 na mediana** (rodadas individuais entre 89 e 92): no limite |
| CLS ≤ 0,1 | ✅ 0 em tudo |
| LCP ≤ 2,5 s | ✅ /inicio (2,2 s). /corretores: 2,6 s com limitação real e **3,0 s no simulado**, ainda acima da meta |
| INP ≤ 200 ms | Medido só em laboratório: a maioria das interações fica abaixo de 200 ms; a primeira abertura do menu (240 ms) e a âncora do topo (208 ms) passam um pouco |

### Laboratório × campo
Todos os números acima são de **laboratório**. **Não há dados de campo** (CrUX ou Vercel Speed Insights) para estas páginas, e por isso o INP real não pode ser afirmado. O simulado do Lighthouse varia ±5 pontos entre rodadas neste ambiente; por isso usei a mediana.

## 7. Limitações e pendências
- **WebKit (Safari) não foi testado:** o download do navegador WebKit do Playwright foi bloqueado neste ambiente (403). Testei com Chromium emulando iPhone (user agent, toque, áreas seguras). Recomendo conferir no iPhone real pelo link de preview.
- **WhatsApp comercial:** não há número oficial definido. `COMMERCIAL_WHATSAPP` está vazio, então nenhum botão de WhatsApp da Impulsigo aparece. O WhatsApp do personagem de demonstração é fictício.
- **LCP de /corretores no celular (simulado):** 3,0 s. A maior parte é "atraso de renderização" enquanto o JavaScript monta a página sobre o primeiro quadro. O próximo passo seria pré-renderizar a página inteira no build (hidratação em vez de remontar), uma mudança maior que ficou fora desta rodada.
- Os números são de laboratório; o campo só aparece depois de publicado e com tráfego.
- Migrations 0013/0014 seguem sem aplicar no Supabase.

## 8. Arquivos desta auditoria

No repositório (`auditoria-impulsigo/refinamento/`) ficam só `comparativo/` e `navegacao/`; o restante está no ZIP entregue.

- `comparativo/`: primeiras dobras antes × depois (320, 390, 768, 1366).
- `depois/paginas/` e `antes/paginas/`: dobras nos 7 tamanhos e páginas completas (390 e 1366).
- `depois/navegacao/`: menu do celular com "Você está aqui" e cabeçalho com item ativo.
- `depois/personalizador/`: as 5 etapas no celular e no desktop.
- `depois/teste-funcional/`: capturas do teste automatizado.
- `gravacoes/`: o teste funcional inteiro gravado (celular e desktop).
- `lighthouse/`: relatórios HTML/JSON antes (`r3-antes`), final (`final`) e as rodadas da mediana.
