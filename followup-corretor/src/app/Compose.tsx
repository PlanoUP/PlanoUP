import { MessageCircle } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Field, Sheet } from '../components/ui.tsx'
import type { Lead, Outcome } from '../data/types.ts'
import { dateInputToIso, fillScript, isoToDateInput, OUTCOMES, SCRIPT_STAGES, suggestedScriptStage, waLink } from '../lib/followup.ts'
import { useStore } from './store.tsx'

/**
 * Mensagem pronta para o WhatsApp e, na volta, o resultado em um toque.
 * `start="result"` abre direto no resultado (quando a conversa foi por ligação ou pessoalmente).
 */
export function Compose({ lead, onClose, start = 'message' }: { lead: Lead; onClose: () => void; start?: 'message' | 'result' }) {
  const { scripts, properties, interests, profile, repo, run, reload, siteUrl } = useStore()
  const [step, setStep] = useState<'message' | 'result'>(start)
  const suggested = suggestedScriptStage(lead, new Date())
  const ordered = useMemo(() => {
    const list = scripts ?? []
    const rank = (s: string) => (s === suggested ? 0 : 1)
    return [...list].sort((a, b) => rank(a.stage) - rank(b.stage) || a.position - b.position)
  }, [scripts, suggested])
  const propertyTitle = useMemo(() => {
    const ids = interests.filter((i) => i.leadId === lead.id).map((i) => i.propertyId)
    return properties?.find((p) => ids.includes(p.id))?.title ?? null
  }, [interests, properties, lead.id])
  const [scriptId, setScriptId] = useState<string>(() => ordered[0]?.id ?? '')
  const fill = (id: string) => {
    const s = ordered.find((x) => x.id === id)
    return s ? fillScript(s.body, { name: lead.name, property: propertyTitle, broker: profile?.name, site: siteUrl }) : ''
  }
  const [text, setText] = useState(() => fill(ordered[0]?.id ?? ''))
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [date, setDate] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  const pick = (id: string) => {
    setScriptId(id)
    setText(fill(id))
  }

  async function save() {
    if (!outcome) return
    setSaving(true)
    const ok = await run(async () => {
      await repo.registerOutcome(lead.id, outcome, date ? dateInputToIso(date) : null, note.trim() || null)
      await reload(['leads'])
    }, outcome === 'closed' ? 'Negócio fechado! Parabéns.' : 'Registrado. Próximo contato agendado.')
    setSaving(false)
    if (ok) onClose()
  }

  const groups = SCRIPT_STAGES.filter((g) => ordered.some((s) => s.stage === g.id))
  const minDate = isoToDateInput(new Date().toISOString())

  return (
    <Sheet title={step === 'message' ? `Mensagem para ${lead.name.split(' ')[0]}` : `Como foi com ${lead.name.split(' ')[0]}?`} onClose={onClose}>
      {step === 'message' ? (
        <div className="stack">
          {ordered.length > 0 && (
            <Field label="Script" hint={`Sugestão para a etapa do cliente: ${SCRIPT_STAGES.find((g) => g.id === suggested)?.label}.`}>
              <select value={scriptId} onChange={(e) => pick(e.target.value)}>
                {groups.map((g) => (
                  <optgroup key={g.id} label={g.label}>
                    {ordered
                      .filter((s) => s.stage === g.id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </Field>
          )}
          <Field label="Mensagem" hint="Pode ajustar antes de enviar.">
            <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} maxLength={1500} />
          </Field>
          {!lead.phone ? (
            <p className="notice">Este contato está sem WhatsApp. Abra a ficha dele e adicione o número.</p>
          ) : repo.demo ? (
            <>
              <p className="notice">Na demonstração o WhatsApp não abre. No seu app, este botão abre a conversa com a mensagem pronta.</p>
              <button type="button" className="btn btn-wa btn-block" onClick={() => setStep('result')}>
                <MessageCircle size={20} aria-hidden="true" /> Simular envio
              </button>
            </>
          ) : (
            <a className="btn btn-wa btn-block" href={waLink(lead.phone, text)} target="_blank" rel="noreferrer" onClick={() => window.setTimeout(() => setStep('result'), 400)}>
              <MessageCircle size={20} aria-hidden="true" /> Abrir WhatsApp
            </a>
          )}
          <button type="button" className="btn btn-quiet btn-block" onClick={() => setStep('result')}>
            Já falei com o cliente
          </button>
        </div>
      ) : (
        <div className="stack">
          <div className="outcomes" role="radiogroup" aria-label="Resultado">
            {OUTCOMES.map((o) => (
              <button key={o.id} type="button" role="radio" aria-checked={outcome === o.id} className={`outcome outcome-${o.id}${outcome === o.id ? ' is-on' : ''}`} onClick={() => setOutcome(o.id)}>
                {o.label}
              </button>
            ))}
          </div>
          {outcome && outcome !== 'closed' && (
            <Field
              label={outcome === 'visit' ? 'Dia da visita' : 'Próximo contato'}
              hint={
                outcome === 'visit'
                  ? 'Você recebe o lembrete nesse dia.'
                  : `Se deixar em branco: ${outcome === 'replied' ? 'daqui a 2 dias' : outcome === 'no_answer' ? 'amanhã' : 'daqui a 30 dias'}.`
              }
            >
              <input type="date" value={date} min={minDate} onChange={(e) => setDate(e.target.value)} />
            </Field>
          )}
          {outcome && (
            <Field label="Anotação (opcional)">
              <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Ex.: pediu fotos da cozinha" />
            </Field>
          )}
          <button type="button" className="btn btn-block" disabled={!outcome || saving} onClick={() => void save()}>
            {saving ? 'Salvando…' : 'Salvar resultado'}
          </button>
          {start === 'message' && (
            <button type="button" className="btn btn-quiet btn-block" onClick={() => setStep('message')}>
              Voltar à mensagem
            </button>
          )}
        </div>
      )}
    </Sheet>
  )
}
