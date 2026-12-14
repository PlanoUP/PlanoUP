import { isImpulsigoHost } from '@/tenant/platformBrand'

/** Página das imobiliárias (HTML estático): `/imobiliarias` nos endereços da Impulsigo, `/impulsigo/imobiliarias` nos outros. */
export function imobiliariasHref(): string {
  return typeof window !== 'undefined' && isImpulsigoHost() ? '/imobiliarias' : '/impulsigo/imobiliarias'
}
