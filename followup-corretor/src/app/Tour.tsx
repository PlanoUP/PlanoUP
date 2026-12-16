import { useState } from 'react'
import { useStore } from './store.tsx'

const STEPS = [
  { title: 'Comece pelo Hoje', text: 'Todo dia, esta tela mostra quem você precisa chamar. Os atrasados aparecem primeiro, e os quentes logo depois.' },
  { title: 'Um toque no WhatsApp', text: 'O botão abre a conversa com a mensagem pronta e o nome do cliente. Na volta, marque como foi: o próximo contato é agendado sozinho.' },
  { title: 'Funil e imóveis', text: 'No Funil você vê a etapa de cada cliente. Em Imóveis, cadastre o que tem para vender e ligue cada cliente aos imóveis que interessam.' },
  { title: 'Seus dados são seus', text: 'Em Mais você exporta tudo para planilha quando quiser, edita seu perfil e pode carregar exemplos para treinar.' },
]
const KEY = 'fc-tour-done'

/** Tour rápido de primeiro uso (4 passos). Aparece uma vez por aparelho. */
export function Tour() {
  const { repo } = useStore()
  // Na demonstração o tour aparece a cada visita nova; na conta, só na primeira vez no aparelho.
  const store = () => (repo.demo ? sessionStorage : localStorage)
  const [step, setStep] = useState(() => {
    try {
      return store().getItem(KEY) ? -1 : 0
    } catch {
      return -1
    }
  })
  if (step < 0) return null
  const close = () => {
    try {
      store().setItem(KEY, '1')
    } catch {
      /* sem armazenamento */
    }
    setStep(-1)
  }
  const s = STEPS[step]
  const last = step === STEPS.length - 1
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      <div className="tour-card">
        <div className="tour-dots" aria-hidden="true">
          {STEPS.map((_, i) => (
            <span key={i} className={i === step ? 'is-on' : ''} />
          ))}
        </div>
        <h2 id="tour-title">{s.title}</h2>
        <p>{s.text}</p>
        <div className="tour-actions">
          <button type="button" className="btn btn-quiet" onClick={close}>
            Pular
          </button>
          <button type="button" className="btn" autoFocus onClick={() => (last ? close() : setStep(step + 1))}>
            {last ? 'Começar' : 'Próximo'}
          </button>
        </div>
        <p className="tour-count">
          {step + 1} de {STEPS.length}
        </p>
      </div>
    </div>
  )
}
