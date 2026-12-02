/**
 * Termos de uso e política de privacidade da plataforma Impulsigo (minutas de 02/12/2026).
 * ATENÇÃO: precisam de revisão jurídica antes de irem para produção. Os pontos a revisar estão em
 * docs/legal/REVISAO-JURIDICA.md. Campos entre colchetes devem ser preenchidos com os dados da empresa.
 */
export interface LegalDoc {
  title: string
  updated: string
  sections: { heading: string; body: string[] }[]
}

const COMPANY = 'Impulsigo [razão social e CNPJ a preencher]'
const CONTACT = '[e-mail de privacidade a definir]'

export const TERMS: LegalDoc = {
  title: 'Termos de uso',
  updated: '02/12/2026',
  sections: [
    {
      heading: '1. Quem somos e o que oferecemos',
      body: [
        `A plataforma Impulsigo é oferecida por ${COMPANY} ("Impulsigo"). Ela reúne site profissional, catálogo de imóveis, CRM (gestão de contatos, funil, agenda e propostas) e, quando contratados, serviços de marketing.`,
        'Os recursos disponíveis dependem do plano contratado. Recursos anunciados como "em breve" ainda não fazem parte de nenhum plano.',
      ],
    },
    {
      heading: '2. Conta e acesso',
      body: [
        'Para usar o painel, você cria um acesso com e-mail e senha. Você é responsável por manter a senha em sigilo e pelas ações feitas com o seu acesso. Recomendamos ativar a verificação em duas etapas.',
        'A conta criada pelo site começa "aguardando ativação". A Impulsigo confirma o plano com você e ativa a conta. Nada é cobrado automaticamente na criação da conta.',
      ],
    },
    {
      heading: '3. Planos, pagamento e cancelamento',
      body: [
        'Valores, forma de pagamento e prazos são os da página de planos na data da contratação e os da proposta aceita por você. A implantação, quando houver, é paga uma vez.',
        'Em caso de atraso, a Impulsigo pode suspender o acesso depois do período de tolerância informado na contratação. A suspensão não apaga seus dados.',
        'Você pode cancelar a qualquer momento, conforme as condições da proposta. Depois do cancelamento, você pode pedir a exportação dos seus dados dentro do prazo de retenção (item 6).',
      ],
    },
    {
      heading: '4. Seus dados e os dados dos seus clientes',
      body: [
        'Os imóveis, contatos e informações que você cadastra são seus. Em relação aos dados pessoais dos seus clientes, você é o controlador e a Impulsigo atua como operadora, tratando esses dados só para prestar o serviço, conforme a Lei Geral de Proteção de Dados (Lei 13.709/2018).',
        'Você declara ter base legal para tratar os dados que cadastra ou importa (por exemplo, o pedido de contato feito pelo próprio cliente) e se compromete a atender os pedidos dos titulares.',
      ],
    },
    {
      heading: '5. Uso adequado',
      body: [
        'É proibido usar a plataforma para enviar mensagens em massa não autorizadas (spam), publicar conteúdo ilegal, enganoso ou que viole direitos de terceiros, ou tentar acessar dados de outras contas.',
        'O CRM sugere mensagens e lembra acompanhamentos, mas o envio é feito por você, pelo seu WhatsApp ou e-mail. Você é responsável pelo conteúdo enviado e por respeitar quem pediu para não ser contatado.',
      ],
    },
    {
      heading: '6. Retenção e exportação',
      body: [
        'Durante a assinatura, você pode exportar seus contatos e imóveis em planilha a qualquer momento. Depois do cancelamento, mantemos os dados por [prazo a definir] para permitir a exportação; depois disso, eles são excluídos, salvo obrigação legal de guarda.',
      ],
    },
    {
      heading: '7. Disponibilidade e responsabilidade',
      body: [
        'Trabalhamos para manter a plataforma disponível e segura, mas podem ocorrer interrupções para manutenção ou por falhas de fornecedores de infraestrutura. Avisaremos sobre manutenções programadas sempre que possível.',
        'A Impulsigo não garante resultados de vendas. Números exibidos no painel são calculados a partir dos dados da sua conta.',
      ],
    },
    {
      heading: '8. Alterações e contato',
      body: [
        `Estes termos podem ser atualizados; avisaremos pelo painel ou por e-mail com antecedência razoável. Dúvidas: ${CONTACT}.`,
        'Foro: [cidade/UF a definir].',
      ],
    },
  ],
}

export const PRIVACY: LegalDoc = {
  title: 'Política de privacidade da plataforma',
  updated: '02/12/2026',
  sections: [
    {
      heading: '1. A quem esta política se aplica',
      body: [
        `Esta política explica como ${COMPANY} trata os dados de quem visita os sites da Impulsigo, cria uma conta e usa o painel. Os dados dos clientes cadastrados por um corretor ou imobiliária no CRM são tratados em nome deles (item 6).`,
      ],
    },
    {
      heading: '2. Dados que coletamos',
      body: [
        'Conta: nome, e-mail, WhatsApp, CRECI (opcional), empresa, segmento e objetivo informados no cadastro.',
        'Uso: páginas visitadas, cliques em botões de contato e origem do acesso, para medir resultados no painel. Não vendemos esses dados.',
        'Pagamento: valores, datas e forma de pagamento. Dados de cartão, quando houver cobrança on-line, ficam com o provedor de pagamento, não com a Impulsigo.',
      ],
    },
    {
      heading: '3. Para que usamos',
      body: [
        'Criar e manter sua conta, prestar o serviço contratado, cobrar, dar suporte, garantir a segurança (prevenção de fraude e acessos indevidos) e cumprir obrigações legais.',
      ],
    },
    {
      heading: '4. Com quem compartilhamos',
      body: [
        'Fornecedores de infraestrutura que hospedam o sistema (como Supabase e Vercel), provedores de e-mail e, quando houver, de pagamento. Eles só recebem o necessário para o serviço. Alguns ficam fora do Brasil, com as garantias exigidas pela LGPD.',
      ],
    },
    {
      heading: '5. Seus direitos',
      body: [
        `Você pode pedir acesso, correção, exportação ou exclusão dos seus dados, e revogar consentimentos, pelo e-mail ${CONTACT}. Respondemos no prazo legal.`,
        'Mensagens comerciais da Impulsigo podem ser canceladas a qualquer momento.',
      ],
    },
    {
      heading: '6. Dados dos clientes cadastrados no CRM',
      body: [
        'O corretor ou a imobiliária que usa o CRM decide quais dados cadastrar e para quê (controlador). A Impulsigo guarda e processa esses dados só para fornecer o sistema (operadora). Pedidos desses titulares devem ser feitos ao corretor ou à imobiliária; a Impulsigo ajuda a atendê-los.',
        'Quando houver atendimento automatizado por inteligência artificial, o cliente final será informado de que está falando com um assistente virtual e poderá pedir atendimento humano.',
      ],
    },
    {
      heading: '7. Segurança e retenção',
      body: [
        'Usamos conexão criptografada, isolamento dos dados de cada conta no banco de dados, controle de acesso por função e verificação em duas etapas opcional. Mantemos os dados enquanto a conta existir e pelo prazo dos termos de uso após o cancelamento, salvo obrigação legal.',
      ],
    },
    {
      heading: '8. Contato do encarregado (DPO)',
      body: [`Encarregado de dados: [nome a definir] · ${CONTACT}.`],
    },
  ],
}
