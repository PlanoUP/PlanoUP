import { Check, Copy, Download, Loader2, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { copyLink, shareLink } from '@/broker/share'

type QrLib = typeof import('@/lib/qr')

/**
 * QR Code de um link, gerado no navegador (a biblioteca só é baixada quando o QR aparece na tela).
 * Ações: baixar PNG para imprimir, compartilhar e copiar o endereço.
 */
export function QrPanel({ url, title, fileName, tone = 'light' }: { url: string; title: string; fileName: string; tone?: 'light' | 'dark' }) {
  const [lib, setLib] = useState<QrLib | null>(null)
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let alive = true
    void import('@/lib/qr').then((m) => alive && setLib(m))
    return () => {
      alive = false
    }
  }, [])
  const matrix = lib?.qrMatrix(url)
  const dark = tone === 'dark'

  async function download() {
    if (!lib) return
    setBusy(true)
    try {
      lib.downloadBlob(await lib.qrPngBlob(url), fileName)
    } finally {
      setBusy(false)
    }
  }

  const btn = `inline-flex h-11 items-center justify-center gap-2 rounded-full px-4 text-[14px] font-semibold ${
    dark ? 'bg-white/10 text-white hover:bg-white/15' : 'bg-sand text-navy-950 hover:bg-sand-200'
  }`
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <div className="flex size-44 shrink-0 items-center justify-center rounded-2xl bg-white p-3 shadow-card">
        {matrix ? (
          <svg viewBox={`0 0 ${matrix.length} ${matrix.length}`} className="size-full" role="img" aria-label={`QR Code: ${title}`} shapeRendering="crispEdges">
            <path d={lib!.qrSvgPath(matrix)} fill="#0b1f4d" />
          </svg>
        ) : (
          <Loader2 className="size-6 animate-spin text-slate" aria-label="Gerando o QR Code" />
        )}
      </div>
      <div className="w-full min-w-0 flex-1">
        <p className={`text-[13px] break-all ${dark ? 'text-white/70' : 'text-slate'}`}>{url}</p>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button type="button" onClick={() => void download()} disabled={!lib || busy} className={btn}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />} Baixar PNG
          </button>
          <button type="button" onClick={() => void shareLink({ title, url })} className={btn}>
            <Share2 className="size-4" aria-hidden="true" /> Compartilhar
          </button>
          <button
            type="button"
            onClick={() => void copyLink(url).then((ok) => ok && (setCopied(true), setTimeout(() => setCopied(false), 2000)))}
            className={btn}
          >
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? 'Copiado' : 'Copiar link'}
          </button>
        </div>
      </div>
    </div>
  )
}
