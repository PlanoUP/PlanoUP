/*
 * Service worker do painel (escopo /dashboard).
 * Guarda SOMENTE arquivos públicos e imutáveis do app (/assets/*, ícones) e a "casca" HTML do painel,
 * que não tem dados. Nunca guarda respostas do banco (Supabase), da API (/api) nem páginas com dados:
 * contatos, imóveis e indicadores sempre vêm da rede.
 */
const VERSION = 'impulsigo-painel-v1'
const SHELL = '/dashboard'

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.add(new Request(SHELL, { cache: 'reload' })))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return // Supabase, mapas, imagens externas: direto na rede
  if (url.pathname.startsWith('/api/')) return

  // Navegação no painel: sempre a rede; sem conexão, a casca do app (ela mesma mostra o aviso de erro).
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).catch(() => caches.match(SHELL).then((r) => r || Response.error())))
    return
  }

  // Arquivos do build têm nome com hash: podem ficar em cache sem risco de versão velha.
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/pwa/')) {
    event.respondWith(
      caches.open(VERSION).then((cache) =>
        cache.match(req).then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              if (res.ok && res.type === 'basic') cache.put(req, res.clone())
              return res
            }),
        ),
      ),
    )
  }
})
