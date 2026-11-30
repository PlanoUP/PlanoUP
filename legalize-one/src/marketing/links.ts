/** Página das imobiliárias (HTML estático): `/imobiliarias` em impulsigo.vercel.app, `/impulsigo/imobiliarias` nos outros endereços. */
export function imobiliariasHref(): string {
  return typeof window !== 'undefined' && window.location.hostname === 'impulsigo.vercel.app' ? '/imobiliarias' : '/impulsigo/imobiliarias'
}
