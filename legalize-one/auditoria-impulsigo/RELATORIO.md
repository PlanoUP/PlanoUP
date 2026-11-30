# Impulsigo — Revolução visual, experiência interativa e conversão (P0)

Branch: `claude/impulsigo-experiencia-p0` (a partir de `claude/legalize-corretor-fase-01`).
Versão segura anterior: tag `impulsigo-antes-p0`.
Produção: **não alterada**. O endereço impulsigo.vercel.app continua apontando para a versão anterior até a sua aprovação.

## Como navegar nesta pasta

| Pasta | Conteúdo |
| --- | --- |
| `antes/` | Páginas antes da mudança (`inicio`, `corretores`, `imobiliarias`, `demo-painel`, `demo-site-corretor`) em 1920×1080, 1366×768, 768×1024 e 390×844. |
| `depois/paginas/` | As mesmas páginas depois, nos 4 tamanhos, mais `corretores-fundadores-previa` (oferta Fundadores em modo de prévia interna). |
| `depois/interacoes/` | Passo a passo em computador (1366) e celular (390): antes/depois, painel ao vivo (novo contato, CRM, proposta, agenda, imóvel, financeiro), personalizador (vazio → preenchido → MODERN/Vinho → celular → ESSENTIAL) e formulário preenchido pelo personalizador. |
| `comparativo/` | Topo de `/inicio` e `/corretores`, antes × depois, em computador e celular. |
| `gravacoes/` | Vídeos da navegação completa em `/corretores` (computador e celular). |

Validação: 0 erros de console nas 5 páginas × 4 tamanhos e nos dois roteiros de interação.

## O que mudou

**Páginas da Impulsigo dentro do app (React)**
- `/inicio` (empresa): hero escuro com feixe de luz e grade, palco em perspectiva com notebook (painel real), celular (site real do corretor), notificação de contato e mini-gráfico; lista editorial de soluções; narrativa por rolagem em 5 momentos (identidade, portfólio, clientes, gestão, resultados) com a tela do notebook mudando conforme a rolagem, sem travar a página; pilares; chamada final.
- `/corretores` (Impulsigo Corretor), com as 12 seções pedidas:
  1. Hero "Você vende imóveis. Nós elevamos a sua imagem." com o personagem num arco de luz, linhas de arquitetura e cartões flutuantes. O personagem está identificado como demonstrativo, com foto criada por IA.
  2. Demonstração da página profissional (narrativa por rolagem).
  3. Dores do corretor autônomo e o que muda.
  4. Comparador antes/depois arrastável, que também funciona pelo teclado (setas, Home e End), sem promessa de resultado financeiro.
  5. Painel ao vivo com abas Visão geral, Meus imóveis, CRM, Agenda, Marketing, Financeiro e Meu site. É possível simular novo contato, agendar visita, registrar proposta, mover card no funil (arrastando ou pelo seletor) e atualizar imóvel. Os indicadores reagem às simulações.
  6. **Personalizador "Veja como seria o seu site"** (prioridade máxima), detalhado na seção própria abaixo.
  7. Recursos, separados em "já vem" e "no roteiro (em breve)".
  8. Três modelos lado a lado (notebook + celular) e a experiência premium, que abre o tour 360° real do produto.
  9. Planos Presença Pro (R$ 99/mês + R$ 990) e Premium (R$ 249/mês + R$ 2.490), preservados. Inclui o Programa Fundadores configurável e desligado.
  10. Como funciona a contratação, em 7 passos e com aprovação do cliente.
  11. Perguntas frequentes.
  12. Chamada final com formulário de contato.

**Personalizador**
- Campos:
  - nome, CRECI, anos de experiência e forma de apresentação;
  - foto e logo, que ficam só no navegador e não são enviadas;
  - cidade, regiões e especialidades (com atalhos);
  - modelo SIGNATURE, MODERN ou ESSENTIAL;
  - 6 paletas ou cores livres;
  - título principal e subtítulo;
  - WhatsApp e Instagram.
- Prévia em tempo real com os **mesmos componentes do site publicado** (`BrokerHeroView` e `PropertyCard`), com alternância computador/celular e troca de modelo na própria prévia.
- Indicador de progresso. No celular, o preenchimento é feito em 4 etapas.
- Os botões "Quero publicar meu site" e "Solicitar minha página profissional" levam ao formulário de contato já preenchido (nome, WhatsApp, cidade, CRECI) e anexam um resumo da prévia, sem as imagens.
- Nada é publicado e nenhuma conta é criada.

**Base técnica**
- O topo do site do corretor virou um componente compartilhado (`src/broker/BrokerHeroView.tsx`) com 3 modelos. O modelo Signature é idêntico ao anterior; isso foi conferido pixel a pixel nos 4 tamanhos.
- O funil (`LeadBoard`) saiu de `LeadList` para ser reutilizado. Ganhou a opção `linkTo={null}` para demonstrações.
- Movimento:
  - apenas `transform` e `opacity`, sem bibliotecas novas;
  - tudo desligado com "reduzir movimento";
  - telas dos aparelhos são inertes (sem foco nem clique).
- SEO/compartilhamento:
  - título, descrição, canonical e Open Graph por página;
  - `dist/impulsigo.html` é gerado no build, com as tags da Impulsigo para WhatsApp, LinkedIn e buscadores;
  - imagem `public/impulsigo/og.jpg`;
  - o `index.html` da Legalize não muda.
- Analytics: eventos `impulsigo_demo_viewed`, `live_panel_action`, `before_after_used`, `builder_started`, `builder_template_changed`, `builder_completed`, `plan_selected`, `contract_requested`. Vão só para `dataLayer`/GTM, Meta e GA quando instalados. Nada é gravado no banco e não há duplicidade.
- `vercel.json`: `/inicio` e `/corretores` agora abrem o app (via `impulsigo.html`). `/imobiliarias` e `/impulsigo/*` continuam nas páginas estáticas.

## Funcional × simulado

| Item | Situação |
| --- | --- |
| Personalizador e prévia | Funcional, 100% no navegador. Não publica, não cria conta, não envia imagens. |
| Formulário de contato (`#contratar`) | Funcional: grava um contato na conta da Impulsigo via `submit_lead` (mesma regra da página anterior), com consentimento e anti-robô. Testado com o backend simulado, sem enviar nada à produção. |
| Planos | Informativos. Escolher um plano só preenche o formulário: **sem cobrança**. |
| Programa Fundadores | Configurado em `src/marketing/offer.ts` com `enabled: false`. Aparece só com `?previa=fundadores`, marcado "Prévia interna · não publicada". Sem contador nem escassez artificial. |
| Painel ao vivo | Simulado no navegador com componentes reais (funil, gráfico). Não toca o banco. |
| Abas Marketing e Financeiro | **Prévias**, marcadas na interface; não fazem parte dos planos. |
| Tour 360° | Real (componente do produto), com imóvel de demonstração. |
| Pessoas, imóveis e números | Ilustrativos, com aviso no rodapé e na própria seção. |

## Pendências e limitações

- **Publicação**: preview gerado, produção não alterada. Para ir ao ar, é preciso aprovar a troca do endereço impulsigo.vercel.app para o novo deploy.
- **Fundadores**: é hipótese comercial. Ligar exige aprovação, e os termos ("participação nas decisões…") precisam ser validados.
- **Migrations 0013/0014** continuam só locais (decisão anterior). O formulário da Impulsigo não depende delas.
- O envio real do formulário só pode ser confirmado no ambiente publicado (o teste local usa backend simulado).
- No ambiente de testes, as fotos do Unsplash não carregam, então as capturas mostram as ilustrações substitutas. No site publicado aparecem as fotos.
- P1/P2 (refino do painel, central de divulgação, financeiro, etc.) ficaram de fora, como combinado.
