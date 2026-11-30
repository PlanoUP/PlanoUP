import type { SiteConfig } from './siteConfig'

/**
 * Leva o que o visitante montou no personalizador para o formulário de contratação.
 * Fica só nesta aba (sessionStorage) e SEM imagens: foto e logo nunca saem do navegador.
 */
const KEY = 'impulsigo:site-previa'

export type BuilderDraft = Omit<SiteConfig, 'photo' | 'logo'> & { hasPhoto: boolean; hasLogo: boolean; palette: string }

export function saveDraft(draft: BuilderDraft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    /* navegação privada sem storage: o formulário só não vem preenchido */
  }
  window.dispatchEvent(new Event(KEY))
}

export function loadDraft(): BuilderDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as BuilderDraft) : null
  } catch {
    return null
  }
}

export const DRAFT_EVENT = KEY

/** Resumo legível da prévia para a mensagem do contato. */
export function draftSummary(d: BuilderDraft): string {
  return [
    `Prévia montada no site: modelo ${d.template.toUpperCase()}, paleta ${d.palette}`,
    d.name && `Nome na página: ${d.name}`,
    d.creci && `CRECI: ${d.creci}`,
    d.city && `Cidade: ${d.city}`,
    d.region && `Regiões: ${d.region}`,
    d.specialty && `Especialidades: ${d.specialty}`,
    d.tagline && `Frase principal: ${d.tagline}`,
    d.instagram && `Instagram: @${d.instagram.replace(/^@/, '')}`,
    d.hasPhoto && 'Tem foto profissional para enviar',
    d.hasLogo && 'Tem logo para enviar',
  ]
    .filter(Boolean)
    .join('\n')
}
