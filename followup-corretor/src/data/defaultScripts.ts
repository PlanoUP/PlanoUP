import type { ScriptStage } from './types.ts'

/** Biblioteca inicial de scripts. O corretor edita à vontade; "Restaurar padrão" devolve estes. */
export const DEFAULT_SCRIPTS: { stage: ScriptStage; title: string; body: string }[] = [
  // Primeiro contato
  {
    stage: 'first_contact',
    title: 'Chegou pelo anúncio',
    body: 'Olá, [nome]! Aqui é [corretor], corretor de imóveis. Vi que você se interessou pelo imóvel [imóvel]. Posso te mandar fotos e os detalhes por aqui?',
  },
  {
    stage: 'first_contact',
    title: 'Indicação',
    body: 'Oi, [nome], tudo bem? Sou [corretor], corretor de imóveis. Um cliente meu me passou seu contato dizendo que você está procurando imóvel. Como posso te ajudar?',
  },
  {
    stage: 'first_contact',
    title: 'Entender o que procura',
    body: 'Oi, [nome]! Para eu te mandar só o que faz sentido: você procura casa ou apartamento, em qual bairro e até quanto pretende investir?',
  },
  // Retorno
  {
    stage: 'follow_up',
    title: 'Retorno leve',
    body: 'Oi, [nome]! Passando para saber se você conseguiu ver as informações do imóvel [imóvel]. Ficou alguma dúvida?',
  },
  {
    stage: 'follow_up',
    title: 'Novidade parecida',
    body: '[nome], entrou um imóvel com o perfil que você me falou. Quer que eu te mande as fotos antes de divulgar?',
  },
  {
    stage: 'follow_up',
    title: 'Pergunta direta',
    body: 'Oi, [nome]! Você ainda está procurando imóvel ou já resolveu? Me fala com sinceridade para eu não te incomodar à toa.',
  },
  // Visita
  {
    stage: 'visit',
    title: 'Convite para visita',
    body: '[nome], que tal conhecer o imóvel [imóvel] pessoalmente? Tenho horário amanhã ou no sábado pela manhã. Qual fica melhor para você?',
  },
  {
    stage: 'visit',
    title: 'Confirmar visita',
    body: 'Oi, [nome]! Confirmando nossa visita ao imóvel [imóvel]. Te espero no horário combinado. Se precisar mudar, é só me avisar por aqui.',
  },
  // Pós-visita
  {
    stage: 'post_visit',
    title: 'Impressão da visita',
    body: 'Oi, [nome]! Obrigado pela visita. O que você achou do imóvel [imóvel]? Teve algo que gostou mais ou que te deixou em dúvida?',
  },
  {
    stage: 'post_visit',
    title: 'Simulação de financiamento',
    body: '[nome], se ajudar na decisão, posso fazer uma simulação de financiamento do imóvel [imóvel] com a sua renda. Quer que eu faça?',
  },
  // Proposta
  {
    stage: 'proposal',
    title: 'Enviar proposta',
    body: '[nome], conversei com o proprietário do imóvel [imóvel]. Para levar sua proposta, me confirma o valor e a forma de pagamento que você pensou?',
  },
  {
    stage: 'proposal',
    title: 'Retorno da proposta',
    body: 'Oi, [nome]! Já levei sua proposta e estou aguardando o retorno do proprietário. Assim que tiver resposta, te aviso.',
  },
  // Objeções
  {
    stage: 'objection',
    title: 'Achou caro',
    body: 'Entendo, [nome]. Me diz qual valor ficaria confortável para você? Assim vejo se consigo negociar o imóvel [imóvel] ou te mostro opções nessa faixa.',
  },
  {
    stage: 'objection',
    title: 'Vai pensar',
    body: 'Claro, [nome], decisão importante tem que ser bem pensada. Qual ponto ainda te deixa em dúvida? Posso te ajudar com essa parte.',
  },
  {
    stage: 'objection',
    title: 'Precisa falar com a família',
    body: 'Faz todo sentido, [nome]. Se quiser, marco uma nova visita ao imóvel [imóvel] para vocês verem juntos. Qual dia é melhor?',
  },
  // Fechamento
  {
    stage: 'closing',
    title: 'Chamar para decidir',
    body: '[nome], o proprietário aceitou as condições do imóvel [imóvel]. Podemos avançar com a documentação esta semana?',
  },
  {
    stage: 'closing',
    title: 'Documentos',
    body: 'Oi, [nome]! Para seguir com o imóvel [imóvel], vou precisar de RG, CPF, comprovante de renda e de residência. Pode me mandar por aqui mesmo.',
  },
  // Reativação
  {
    stage: 'reactivation',
    title: 'Reativação 30 dias',
    body: 'Oi, [nome], tudo bem? Faz um tempinho que conversamos. Você ainda está procurando imóvel? Tenho novidades na região que você gosta.',
  },
  {
    stage: 'reactivation',
    title: 'Reativação 60 dias',
    body: '[nome], lembrei de você! Apareceram imóveis novos com o perfil que você procurava. Quer que eu te mande os 3 melhores?',
  },
  {
    stage: 'reactivation',
    title: 'Reativação 90 dias',
    body: 'Oi, [nome]! Faz uns meses que falamos sobre imóvel. Seus planos mudaram ou ainda faz sentido eu te mandar opções?',
  },
  // Pós-venda e indicação
  {
    stage: 'post_sale',
    title: 'Parabéns pela compra',
    body: '[nome], parabéns pela conquista! Foi um prazer te ajudar com o imóvel [imóvel]. Qualquer coisa que precisar, conte comigo.',
  },
  {
    stage: 'post_sale',
    title: 'Pedir indicação',
    body: 'Oi, [nome]! Espero que esteja curtindo o imóvel novo. Se alguém da sua família ou amigos estiver procurando, pode me indicar? Vou cuidar com o mesmo carinho.',
  },
  {
    stage: 'post_sale',
    title: 'Aniversário da compra',
    body: '[nome], hoje faz um ano que você conquistou seu imóvel! Passando para desejar muitas felicidades por aí.',
  },
]

/** Pacote do plano Pro: captação e reativação avançada (entra na biblioteca das contas Pro). */
export const DEFAULT_SCRIPTS_PRO: { stage: ScriptStage; title: string; body: string }[] = [
  {
    stage: 'first_contact',
    title: 'Captação: contato que veio do site',
    body: 'Oi, [nome]! Aqui é [corretor]. Recebi seu contato pelo meu site sobre o imóvel [imóvel]. Ainda está disponível! Prefere que eu mande um vídeo por aqui ou já marcamos uma visita?',
  },
  {
    stage: 'first_contact',
    title: 'Captação: resposta em menos de 5 minutos',
    body: '[nome], tudo bem? Vi agora sua mensagem. Para eu já separar as melhores opções: é para morar ou investir, e qual bairro você prefere?',
  },
  {
    stage: 'first_contact',
    title: 'Captação: proprietário que quer vender',
    body: 'Olá, [nome]! Sou [corretor], corretor de imóveis na região. Vi que você tem um imóvel à venda. Posso fazer uma avaliação gratuita e te mostrar quanto imóveis parecidos estão saindo?',
  },
  {
    stage: 'follow_up',
    title: 'Captação: mandar link do site',
    body: '[nome], separei os imóveis que combinam com o que você procura no meu site. Dá uma olhada e me diz qual chamou mais sua atenção: [site]',
  },
  {
    stage: 'follow_up',
    title: 'Captação: lista curta de opções',
    body: 'Oi, [nome]! Em vez de te mandar dezenas de anúncios, escolhi 3 imóveis que batem com o que você me falou. Posso mandar?',
  },
  {
    stage: 'follow_up',
    title: 'Captação: entender o prazo',
    body: '[nome], para eu te ajudar melhor: você pensa em se mudar ainda este ano ou está começando a pesquisar agora?',
  },
  {
    stage: 'reactivation',
    title: 'Reativação: imóvel novo no perfil',
    body: 'Oi, [nome]! Lembrei de você na hora: acabou de entrar um imóvel com o que você queria. Quer ver as fotos antes de eu anunciar?',
  },
  {
    stage: 'reactivation',
    title: 'Reativação: baixou o preço',
    body: '[nome], boa notícia: o proprietário do imóvel [imóvel] baixou o valor. Ainda faz sentido para você? Posso te mandar as condições novas.',
  },
  {
    stage: 'reactivation',
    title: 'Reativação: mudou de ideia?',
    body: 'Oi, [nome]! Faz um tempo que falamos. Mudou alguma coisa no que você procura (bairro, valor, tamanho)? Assim eu atualizo sua busca.',
  },
  {
    stage: 'reactivation',
    title: 'Reativação: financiamento',
    body: '[nome], as condições de financiamento mudaram desde a última vez que conversamos. Quer que eu faça uma simulação nova para você, sem compromisso?',
  },
  {
    stage: 'reactivation',
    title: 'Reativação: última tentativa',
    body: 'Oi, [nome]! Não quero te incomodar: vou pausar as mensagens por aqui. Se quiser retomar a busca, é só me chamar que eu volto com as melhores opções.',
  },
  {
    stage: 'post_sale',
    title: 'Indicação: pedido com motivo',
    body: '[nome], ajudar sua família foi muito especial. Se você conhece alguém que também quer comprar ou vender, me indica? Eu cuido com o mesmo cuidado e te mantenho informado.',
  },
]
