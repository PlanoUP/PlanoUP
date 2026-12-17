/**
 * Links de pagamento da Cakto, um por oferta. É o único lugar para colar os links:
 * cole o "link do checkout" de cada oferta entre as aspas, faça o commit e publique.
 * (Também dá para definir pelas variáveis VITE_CHECKOUT_URL_* na Vercel; a variável vence.)
 *
 * Enquanto um link estiver vazio, o botão daquele plano mostra "Compra abre em breve"
 * e a página não cita a Cakto como forma de pagamento.
 */
export const CHECKOUT_LINKS = {
  /** Essencial, R$ 97, pagamento único. Ex.: 'https://pay.cakto.com.br/abc123' */
  essencial: '',
  /** Pro, R$ 197, pagamento único. */
  pro: '',
  /** Upgrade Essencial → Pro, R$ 100 (a diferença), pagamento único. */
  upgrade: '',
}
