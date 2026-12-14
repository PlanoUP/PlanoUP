/**
 * Dados fixos do site da Legalize. Os contatos (WhatsApp, e-mail, Instagram, CRECI, cidades) vêm do
 * cadastro dele na Impulsigo e mudam sozinhos quando ele edita "Meu site" no painel; aqui só o que
 * não existe no cadastro.
 */
export const SITE = {
  /** Endereço da conta dele na Impulsigo: liga o site aos imóveis e ao CRM. */
  brokerSlug: 'legalize-solucoes-imobiliaria',
  brand: 'Legalize',
  legalName: 'Legalize Soluções Imobiliárias',
  ceoName: 'Gleudson Vasconcelos',
  ceoRole: 'CEO e fundador da Legalize',
  yearsInMarket: 10,
  dreamsDelivered: 300,
  /** Usados se o cadastro não carregar (sem internet, por exemplo). */
  fallback: {
    whatsapp: '5584996455032',
    email: 'legalizeimoveis01@gmail.com',
    instagramUrl: 'https://www.instagram.com/legalize.solucoesimobiliaria',
    creci: 'CRECI 9832',
    city: 'São Gonçalo do Amarante',
    state: 'RN',
    regions: ['São Gonçalo do Amarante', 'Extremoz', 'Parnamirim', 'Macaíba'],
    specialties: ['Casas populares', 'Primeiro imóvel'],
    tagline: 'Seu sonho se realiza aqui!',
  },
  /** Painel completo (CRM, funil, agenda) da Impulsigo. */
  panelUrl: 'https://impulsigo.vercel.app/dashboard',
  resetPasswordUrl: 'https://impulsigo.vercel.app/redefinir-senha',
} as const
