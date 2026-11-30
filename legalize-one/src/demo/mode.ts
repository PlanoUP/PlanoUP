/**
 * Modo demonstração do corretor autônomo (sem login, sem banco).
 *
 * Abrir `/demo` (ou `/demonstracao`) liga o modo nesta aba: o app inteiro passa a conversar com um
 * "banco" em memória no navegador (src/demo/server.ts) com o corretor fictício Lucas Andrade.
 * Nada é lido nem gravado no Supabase. Fechar a aba ou "Sair da demonstração" desliga.
 */
const KEY = 'impulsigo:demo'
export const DEMO_ENTRY_PATHS = ['/demo', '/demonstracao']
/** Endereço da página pública do corretor fictício (`/corretor/demo`). */
export const DEMO_BROKER_SLUG = 'demo'

export function isDemoMode(): boolean {
  try {
    return typeof window !== 'undefined' && window.sessionStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** Chamado antes do app montar: liga o modo se a aba abriu por um endereço de demonstração. */
export function bootDemoFromUrl(): void {
  if (typeof window === 'undefined') return
  const path = window.location.pathname.replace(/\/+$/, '') || '/'
  if (!DEMO_ENTRY_PATHS.includes(path)) return
  try {
    window.sessionStorage.setItem(KEY, '1')
  } catch {
    return
  }
  window.history.replaceState(null, '', '/dashboard')
}

export function exitDemo(): void {
  try {
    for (const k of Object.keys(window.sessionStorage)) if (k.startsWith('impulsigo:demo')) window.sessionStorage.removeItem(k)
  } catch {
    // sem armazenamento: nada a limpar
  }
  window.location.assign('/')
}
