import { Film, Loader2, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useAsyncData } from '@/hooks/useAsyncData'
import { limitOf } from '@/lib/entitlements'
import { parseVideoUrl } from '@/lib/video'
import { inputClass } from './FormParts'
import { addVideo, deleteVideo, listVideos, type PanelVideo } from './mediaApi'
import { usePlan } from './usePlan'

/** Vídeos do anúncio (planos Pro e 360°): cole o link do YouTube ou do Vimeo. O vídeo continua hospedado lá. */
export function VideoManager({ tenantId, propertyId, editable }: { tenantId: string; propertyId: string; editable: boolean }) {
  const plan = usePlan(tenantId)
  const [version, setVersion] = useState(0)
  const { data } = useAsyncData(() => listVideos(propertyId), `videos:${propertyId}:${version}`)
  const [url, setUrl] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const videos = data ?? []

  if (!plan) return <div className="h-16 animate-pulse rounded-2xl bg-sand" aria-busy="true" />
  if (!plan.features.property_videos) {
    return (
      <p className="rounded-2xl bg-sand p-4 text-[14.5px] text-navy-950">
        Vídeos nos anúncios fazem parte dos planos <strong>Pro</strong> e <strong>360°</strong>. Fale com a Impulsigo para mudar de plano.
      </p>
    )
  }
  const max = limitOf(plan, 'max_videos_per_property') ?? 0
  const full = videos.length >= max

  async function run(task: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await task()
      setVersion((v) => v + 1)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Algo deu errado. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  // Sem <form>: a tela do imóvel já é um formulário (formulários aninhados enviariam o imóvel).
  function submit() {
    const parsed = parseVideoUrl(url)
    if (!parsed) return setError('Use um link do YouTube ou do Vimeo (começando com https://).')
    void run(async () => {
      await addVideo(tenantId, propertyId, parsed.url, videos.length)
      setUrl('')
    })
  }

  function remove(v: PanelVideo) {
    if (!window.confirm('Remover este vídeo do anúncio? O vídeo continua no YouTube/Vimeo.')) return
    void run(() => deleteVideo(v))
  }

  return (
    <div>
      {videos.length > 0 && (
        <ul className="mb-4 space-y-2">
          {videos.map((v) => {
            const p = parseVideoUrl(v.url)
            return (
              <li key={v.id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-card">
                <Film className="size-5 shrink-0 text-slate" aria-hidden="true" />
                <a href={p?.url ?? v.url} target="_blank" rel="noreferrer" className="min-w-0 flex-1 truncate text-[14px] font-medium text-navy-800 underline">
                  {p ? `${p.provider === 'youtube' ? 'YouTube' : 'Vimeo'} · ${p.id}` : v.url}
                </a>
                {editable && (
                  <button type="button" onClick={() => remove(v)} disabled={busy} aria-label="Remover vídeo" className="flex size-10 items-center justify-center rounded-full text-slate hover:bg-sand hover:text-red-700">
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      )}
      {editable && !full && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="video-url" className="sr-only">Link do vídeo</label>
          <input
            id="video-url"
            type="url"
            inputMode="url"
            placeholder="https://www.youtube.com/watch?v=…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                submit()
              }
            }}
            className={inputClass}
          />
          <button type="button" onClick={submit} disabled={busy || !url.trim()} className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-navy-800 px-5 text-sm font-semibold text-white hover:bg-navy-700 disabled:opacity-50">
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />} Adicionar vídeo
          </button>
        </div>
      )}
      <p className="mt-2 text-[13px] text-slate">
        {videos.length} de {max} vídeos. Envie o vídeo para o YouTube (pode ser "Não listado") ou para o Vimeo e cole o link aqui. Ele só
        carrega no anúncio quando o visitante clicar.
      </p>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-[14px] text-red-800">
          {error}
        </p>
      )}
    </div>
  )
}
