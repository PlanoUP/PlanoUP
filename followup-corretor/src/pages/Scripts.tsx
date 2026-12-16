import { Copy, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react'
import { Fragment, useState, type FormEvent } from 'react'
import { useStore } from '../app/store.tsx'
import { Field, Loading, Sheet } from '../components/ui.tsx'
import type { Script, ScriptStage } from '../data/types.ts'
import { SCRIPT_STAGES } from '../lib/followup.ts'
import { DEFAULT_SCRIPTS_PRO } from '../data/defaultScripts.ts'
import { Upgrade } from './Site.tsx'

/** Mostra [nome] e [imóvel] destacados. */
function Body({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]{2,12}\])/g)
  return (
    <p className="script-body">
      {parts.map((p, i) => (/^\[[^\]]+\]$/.test(p) ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>))}
    </p>
  )
}

export function Scripts() {
  const { scripts, repo, run, reload, toast, pro } = useStore()
  const [stage, setStage] = useState<ScriptStage>('first_contact')
  const [editing, setEditing] = useState<(Omit<Script, 'id'> & { id?: string }) | null>(null)
  if (!scripts) return <Loading />
  const list = scripts.filter((s) => s.stage === stage).sort((a, b) => a.position - b.position)

  const copy = async (s: Script) => {
    try {
      await navigator.clipboard.writeText(s.body)
      toast('Copiado. As variáveis entre colchetes são trocadas quando você envia pelo Hoje.')
    } catch {
      toast('Não foi possível copiar neste navegador.', 'error')
    }
  }
  const remove = (s: Script) =>
    window.confirm(`Apagar o script "${s.title}"?`) &&
    void run(async () => {
      await repo.deleteScript(s.id)
      await reload(['scripts'])
    }, 'Script apagado.')
  const restore = () =>
    void run(async () => {
      await repo.restoreScripts()
      await reload(['scripts'])
    }, 'Scripts padrão de volta. Os que você editou continuam como estão.')

  return (
    <div className="page">
      <header className="page-head">
        <h1>Scripts de WhatsApp</h1>
        <button type="button" className="btn" onClick={() => setEditing({ stage, title: '', body: '', position: list.length })}>
          <Plus size={18} aria-hidden="true" /> Novo script
        </button>
      </header>
      <p className="lead-text">
        Mensagens prontas por etapa. Use <mark>[nome]</mark>, <mark>[imóvel]</mark>, <mark>[corretor]</mark>{pro ? <> e <mark>[site]</mark></> : null}: na hora de enviar, entram o primeiro nome do cliente, o imóvel de interesse e o seu nome. Escreva "o imóvel [imóvel]" para a frase ficar certa com ou sem imóvel ligado.
      </p>
      <div className="chip-row" role="tablist" aria-label="Etapas">
        {SCRIPT_STAGES.map((g) => (
          <button key={g.id} type="button" role="tab" aria-selected={stage === g.id} className={`chip${stage === g.id ? ' is-on' : ''}`} onClick={() => setStage(g.id)}>
            {g.label} <span>{scripts.filter((s) => s.stage === g.id).length}</span>
          </button>
        ))}
      </div>
      {list.length === 0 ? (
        <p className="muted">Nenhum script nesta etapa. Crie um com o botão "Novo script".</p>
      ) : (
        <ul className="script-list">
          {list.map((s) => (
            <li key={s.id} className="card script">
              <h2>{s.title}</h2>
              <Body text={s.body} />
              <div className="script-actions">
                <button type="button" className="btn btn-small btn-quiet" onClick={() => void copy(s)}>
                  <Copy size={16} aria-hidden="true" /> Copiar
                </button>
                <button type="button" className="btn btn-small btn-quiet" onClick={() => setEditing(s)}>
                  <Pencil size={16} aria-hidden="true" /> Editar
                </button>
                <button type="button" className="icon-btn" onClick={() => remove(s)} aria-label={`Apagar ${s.title}`}>
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {!pro && (
        <section className="card pro-pack" aria-labelledby="pack-t">
          <h2 id="pack-t">
            Pacote Pro: {DEFAULT_SCRIPTS_PRO.length} scripts de captação e reativação <span className="plan-badge is-pro">Pro</span>
          </h2>
          <ul>
            {DEFAULT_SCRIPTS_PRO.slice(0, 6).map((s) => (
              <li key={s.title}>{s.title}</li>
            ))}
            <li>e mais {DEFAULT_SCRIPTS_PRO.length - 6}…</li>
          </ul>
          <Upgrade compact />
        </section>
      )}
      <button type="button" className="btn btn-quiet restore" onClick={restore}>
        <RotateCcw size={16} aria-hidden="true" /> Restaurar scripts padrão
      </button>
      {editing && <ScriptForm script={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function ScriptForm({ script, onClose }: { script: Omit<Script, 'id'> & { id?: string }; onClose: () => void }) {
  const { repo, run, reload } = useStore()
  const [s, setS] = useState(script)
  const [saving, setSaving] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (s.title.trim().length < 2 || s.body.trim().length < 2) return
    setSaving(true)
    const ok = await run(async () => {
      await repo.saveScript(s)
      await reload(['scripts'])
    }, 'Script salvo.')
    setSaving(false)
    if (ok) onClose()
  }
  return (
    <Sheet title={script.id ? 'Editar script' : 'Novo script'} onClose={onClose}>
      <form className="stack" onSubmit={(e) => void submit(e)}>
        <Field label="Etapa">
          <select value={s.stage} onChange={(e) => setS({ ...s, stage: e.target.value as ScriptStage })}>
            {SCRIPT_STAGES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nome do script" hint="Só para você achar depois.">
          <input value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} maxLength={80} required />
        </Field>
        <Field label="Mensagem" hint="[nome], [imóvel] e [corretor] são trocados na hora de enviar.">
          <textarea rows={6} value={s.body} onChange={(e) => setS({ ...s, body: e.target.value })} maxLength={1500} required />
        </Field>
        <button className="btn btn-block" disabled={saving || s.title.trim().length < 2 || s.body.trim().length < 2}>
          {saving ? 'Salvando…' : 'Salvar script'}
        </button>
      </form>
    </Sheet>
  )
}
