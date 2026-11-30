/**
 * Vídeos dos anúncios: só links de plataformas compatíveis (YouTube e Vimeo). O vídeo continua
 * hospedado lá — não ocupa armazenamento nem transferência da Impulsigo.
 */
export interface VideoEmbed {
  provider: 'youtube' | 'vimeo'
  id: string
  /** Endereço do player, sem reprodução automática. */
  embedUrl: string
  /** Link original (abrir na plataforma). */
  url: string
}

const YT_ID = /^[A-Za-z0-9_-]{11}$/

export function parseVideoUrl(input: string): VideoEmbed | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'https:') return null
  const host = url.hostname.replace(/^(www|m)\./, '')
  let id: string | null = null
  if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0]
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') id = url.searchParams.get('v')
    else {
      const m = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?#]+)/)
      id = m?.[1] ?? null
    }
  }
  if (id && YT_ID.test(id)) {
    return {
      provider: 'youtube',
      id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0`,
      url: `https://www.youtube.com/watch?v=${id}`,
    }
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const m = url.pathname.match(/^\/(?:video\/)?(\d{6,12})(?:\/([0-9a-f]{6,20}))?\/?$/)
    if (m) {
      const hash = m[2] ?? url.searchParams.get('h') ?? ''
      return {
        provider: 'vimeo',
        id: m[1],
        embedUrl: `https://player.vimeo.com/video/${m[1]}${hash ? `?h=${hash}&` : '?'}dnt=1`,
        url: `https://vimeo.com/${m[1]}${hash ? `/${hash}` : ''}`,
      }
    }
  }
  return null
}
