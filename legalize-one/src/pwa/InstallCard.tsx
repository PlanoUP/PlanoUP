import { Download, Share, SquarePlus } from 'lucide-react'
import { useState } from 'react'
import { promptInstall, useInstallState } from './install'

/** Convite para instalar o painel como app (Android/Chrome: botão; iPhone: instrução do Safari). */
export function InstallCard() {
  const state = useInstallState()
  const [steps, setSteps] = useState(false)
  if (state === 'installed' || state === 'unavailable') return null
  return (
    <section className="rounded-2xl bg-navy-950 p-4 text-white shadow-card">
      <div className="flex items-center gap-3">
        <img src="/pwa/icon-192.png" alt="" className="size-12 rounded-xl" width={48} height={48} />
        <div className="min-w-0">
          <p className="font-display text-[16.5px] font-bold">Instale o painel no celular</p>
          <p className="text-[13.5px] text-white/70">Abre direto da tela inicial, em tela cheia, como um app.</p>
        </div>
      </div>
      {state === 'prompt' ? (
        <button
          type="button"
          onClick={() => void promptInstall()}
          className="mt-4 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-gold-400 text-[15px] font-semibold text-navy-950"
        >
          <Download className="size-4" aria-hidden="true" /> Instalar app
        </button>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setSteps((v) => !v)}
            aria-expanded={steps}
            className="mt-4 inline-flex h-12 w-full items-center justify-center rounded-full bg-gold-400 text-[15px] font-semibold text-navy-950"
          >
            Como instalar no iPhone
          </button>
          {steps && (
            <ol className="mt-3 space-y-2 text-[14px] text-white/85">
              <li className="flex items-center gap-2">
                1. Toque em <Share className="size-4" aria-label="Compartilhar" /> no Safari.
              </li>
              <li className="flex items-center gap-2">
                2. Escolha <SquarePlus className="size-4" aria-hidden="true" /> “Adicionar à Tela de Início”.
              </li>
              <li>3. Toque em “Adicionar”.</li>
            </ol>
          )}
        </>
      )}
    </section>
  )
}
