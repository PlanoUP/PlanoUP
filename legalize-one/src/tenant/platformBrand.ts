/** Endereço próprio da Impulsigo: login e painel usam a marca da plataforma, não a da imobiliária padrão. */
export const IMPULSIGO_HOST = 'impulsigo.vercel.app'

export function isImpulsigoHost(hostname: string = typeof window !== 'undefined' ? window.location.hostname : ''): boolean {
  return hostname === IMPULSIGO_HOST
}
