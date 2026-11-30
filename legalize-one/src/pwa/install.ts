import { useSyncExternalStore } from 'react'

/**
 * App instalável do painel (PWA): manifesto, ícones e service worker são ligados só nas telas do painel,
 * para o site público das imobiliárias e as páginas comerciais não virarem "app" por engano.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
let installed = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

function addHead(tag: 'link' | 'meta', attrs: Record<string, string>) {
  const key = tag === 'link' ? `link[rel="${attrs.rel}"]` : `meta[name="${attrs.name}"]`
  if (document.head.querySelector(key)) return
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  document.head.appendChild(el)
}

let enabled = false
export function enablePanelApp(): void {
  if (enabled || typeof window === 'undefined') return
  enabled = true
  addHead('link', { rel: 'manifest', href: '/manifest.webmanifest' })
  addHead('link', { rel: 'apple-touch-icon', href: '/pwa/apple-touch-icon.png' })
  addHead('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' })
  addHead('meta', { name: 'mobile-web-app-capable', content: 'yes' })
  addHead('meta', { name: 'apple-mobile-web-app-title', content: 'Impulsigo' })
  addHead('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' })

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    deferred = null
    emit()
  })
  // Só em produção (no modo de desenvolvimento o service worker atrapalharia o recarregamento).
  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    void navigator.serviceWorker.register('/sw.js', { scope: '/dashboard' }).catch(() => undefined)
  }
}

export type InstallState = 'installed' | 'prompt' | 'ios' | 'unavailable'

function state(): InstallState {
  if (installed || window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone) return 'installed'
  if (deferred) return 'prompt'
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS/.test(ua)) return 'ios'
  return 'unavailable'
}

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    state,
    () => 'unavailable',
  )
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false
  await deferred.prompt()
  const { outcome } = await deferred.userChoice
  deferred = null
  emit()
  return outcome === 'accepted'
}
