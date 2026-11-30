import { Play } from 'lucide-react'
import { useState } from 'react'
import { SmartImage } from '@/components/ui/SmartImage'
import type { VideoEmbed } from '@/lib/video'
import type { PropertyImage } from '@/types/property'

/**
 * Vídeos do anúncio (YouTube/Vimeo). Nada de terceiros é baixado até a pessoa clicar: antes disso,
 * só a foto do imóvel com o botão. Depois do clique o player aparece parado (sem reprodução automática).
 */
export function PropertyVideos({ videos, poster, title, className }: { videos: VideoEmbed[]; poster: PropertyImage; title: string; className?: string }) {
  const [open, setOpen] = useState<string | null>(null)
  if (!videos.length) return null
  return (
    <section aria-labelledby="videos-titulo" className={className}>
      <h2 id="videos-titulo" className="font-display text-xl font-bold tracking-[-0.02em] text-navy-950">
        {videos.length > 1 ? 'Vídeos do imóvel' : 'Vídeo do imóvel'}
      </h2>
      <ul className="mt-4 grid gap-4">
        {videos.map((v, i) => (
          <li key={`${v.provider}:${v.id}`} className="overflow-hidden rounded-2xl bg-navy-950 shadow-card">
            <div className="relative aspect-video">
              {open === v.id ? (
                <iframe
                  src={v.embedUrl}
                  title={`Vídeo ${i + 1} de ${title}`}
                  className="absolute inset-0 size-full"
                  loading="lazy"
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  allowFullScreen
                  referrerPolicy="strict-origin-when-cross-origin"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setOpen(v.id)}
                  className="group absolute inset-0 flex items-center justify-center"
                  aria-label={`Carregar o vídeo ${i + 1} do imóvel (${v.provider === 'youtube' ? 'YouTube' : 'Vimeo'})`}
                >
                  <SmartImage src={poster.src} srcSet={poster.srcSet} alt="" fallback={poster.fallback} className="absolute inset-0" imgClassName="opacity-70" sizes="(min-width: 1024px) 720px, 100vw" />
                  <span className="relative flex items-center gap-2.5 rounded-full bg-white px-5 py-3 text-[15px] font-semibold text-navy-950 shadow-float transition group-hover:scale-[1.03]">
                    <Play className="size-5 fill-current" aria-hidden="true" /> Assistir ao vídeo
                  </span>
                  <span className="absolute right-3 bottom-3 rounded-full bg-black/55 px-2.5 py-1 text-[11.5px] text-white">
                    {v.provider === 'youtube' ? 'YouTube' : 'Vimeo'}
                  </span>
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
