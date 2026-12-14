import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Header } from '../components/Layout'
import { useManager } from '../components/useManager'
import { parseMoney, PURPOSE_LABELS, TYPE_LABELS } from '../lib/format'
import {
  createProperty,
  deletePhoto,
  EMPTY_DRAFT,
  getProperty,
  listPhotos,
  setCover,
  updateProperty,
  uploadPhoto,
  type Account,
  type ManagerPhoto,
  type PropertyDraft,
} from '../lib/managerApi'
import { STATUS_LABELS } from './Manager'

const MAX_PHOTOS = 30

function Field({ label, hint, error, children, full }: { label: string; hint?: string; error?: string; children: ReactNode; full?: boolean }) {
  return (
    <label className={`field${full ? ' full' : ''}`}>
      {label}
      {children}
      {hint && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  )
}

function Counter({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <Field label={label}>
      <input type="number" inputMode="numeric" min={0} max={50} value={value} onChange={(e) => onChange(Math.max(0, Math.min(50, Number(e.target.value) || 0)))} />
    </Field>
  )
}

function Photos({ account, propertyId }: { account: Account; propertyId: string }) {
  const [photos, setPhotos] = useState<ManagerPhoto[] | null>(null)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const reload = () => listPhotos(propertyId).then(setPhotos).catch((e: Error) => setError(e.message))
  useEffect(() => {
    void reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propertyId])

  async function add(files: FileList | null) {
    if (!files?.length || !photos) return
    setError('')
    const room = MAX_PHOTOS - photos.length
    const list = Array.from(files).slice(0, room)
    if (files.length > room) setError(`Cada imóvel aceita até ${MAX_PHOTOS} fotos. Enviando as ${room} primeiras.`)
    let position = photos.length
    let hasCover = photos.some((p) => p.isCover)
    for (const [i, file] of list.entries()) {
      setProgress(`Enviando foto ${i + 1} de ${list.length}…`)
      try {
        await uploadPhoto(account, propertyId, file, position++, !hasCover)
        hasCover = true
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Uma foto não foi enviada.')
      }
    }
    setProgress('')
    if (input.current) input.current.value = ''
    void reload()
  }

  async function run(fn: () => Promise<void>) {
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível concluir.')
    }
    void reload()
  }

  return (
    <div className="panel-box">
      <h2>Fotos</h2>
      <p className="muted" style={{ marginTop: 6 }}>
        A primeira foto vira a capa do imóvel no site. Pode enviar direto do celular: as fotos são reduzidas antes de subir.
      </p>
      <div className="upload">
        <input ref={input} type="file" accept="image/*" multiple className="sr-only" id="fotos" onChange={(e) => void add(e.target.files)} />
        <label htmlFor="fotos" className="btn btn-small" aria-disabled={Boolean(progress)}>
          Adicionar fotos
        </label>
        <span className="muted">{progress || (photos ? `${photos.length} de ${MAX_PHOTOS} fotos` : 'Carregando fotos…')}</span>
      </div>
      {error && <p className="notice notice-error" style={{ marginTop: 12 }}>{error}</p>}
      {photos && photos.length > 0 && (
        <ul className="photos">
          {photos.map((ph, i) => (
            <li key={ph.id}>
              <img src={ph.url} alt={`Foto ${i + 1}`} loading="lazy" />
              {ph.isCover && <span className="cover-tag">Capa</span>}
              <span className="photo-actions">
                {!ph.isCover && (
                  <button type="button" className="link" onClick={() => void run(() => setCover(account, propertyId, ph))}>
                    Usar como capa
                  </button>
                )}
                <button
                  type="button"
                  className="link"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => {
                    if (window.confirm('Remover esta foto do imóvel?')) void run(() => deletePhoto(account, propertyId, ph, photos))
                  }}
                >
                  Remover
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Editor({ account, userId, id }: { account: Account; userId: string; id: string | null }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useState<PropertyDraft | null>(id ? null : { ...EMPTY_DRAFT })
  const [priceText, setPriceText] = useState('')
  const [areaText, setAreaText] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    if (!id) return
    getProperty(account, id)
      .then((p) => {
        if (!p) return setMissing(true)
        const { id: _i, slug: _s, cover_image_url: _c, updated_at: _u, ...rest } = p
        void _i, _s, _c, _u
        setDraft(rest)
        setPriceText(p.price ? p.price.toLocaleString('pt-BR') : '')
        setAreaText(p.built_area ? String(p.built_area).replace('.', ',') : '')
      })
      .catch((e: Error) => setNotice({ kind: 'error', text: e.message }))
  }, [account, id])

  if (missing) {
    return (
      <div className="panel-box">
        <h2>Imóvel não encontrado.</h2>
        <p style={{ marginTop: 12 }}>
          <Link className="link" to="/gerente">
            Voltar para seus imóveis
          </Link>
        </p>
      </div>
    )
  }
  if (!draft) return <p className="muted">Carregando imóvel…</p>

  const set = <K extends keyof PropertyDraft>(key: K, value: PropertyDraft[K]) => setDraft((d) => (d ? { ...d, [key]: value } : d))

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!draft) return
    const next: Record<string, string> = {}
    if (draft.title.trim().length < 5) next.title = 'Escreva um título com pelo menos 5 letras, por exemplo "Casa de 2 quartos no Centro".'
    const price = parseMoney(priceText)
    if (priceText.trim() && price === null) next.price = 'Digite só números, por exemplo 180.000.'
    const area = areaText.trim() ? parseMoney(areaText) : null
    if (areaText.trim() && area === null) next.area = 'Digite só números, por exemplo 72.'
    setErrors(next)
    if (Object.keys(next).length) return
    const data = { ...draft, price, built_area: area }
    setSaving(true)
    setNotice(null)
    try {
      if (id) {
        await updateProperty(account, id, data)
        setNotice({ kind: 'ok', text: data.status === 'published' ? 'Alterações salvas. O imóvel está no site.' : 'Alterações salvas.' })
      } else {
        const newId = await createProperty(account, userId, data)
        navigate(`/gerente/imovel/${newId}`, { replace: true, state: { created: true } })
      }
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Não foi possível salvar.' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <div className="mgr-head">
        <h1>{id ? 'Editar imóvel' : 'Cadastrar imóvel'}</h1>
        <Link className="link" to="/gerente">
          Voltar para a lista
        </Link>
      </div>
      {notice && <p className={`notice notice-${notice.kind}`} style={{ marginBottom: 16 }}>{notice.text}</p>}
      <form id="imovel" onSubmit={(e) => void save(e)} noValidate>
        <div className="form-grid">
          <Field label="Título do anúncio" error={errors.title} full hint="Como aparece no site, por exemplo: Casa de 2 quartos com quintal no Centro.">
            <input value={draft.title} onChange={(e) => set('title', e.target.value)} maxLength={140} />
          </Field>
          <Field label="Tipo">
            <select value={draft.type} onChange={(e) => set('type', e.target.value)}>
              {Object.entries(TYPE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Finalidade">
            <select value={draft.purpose} onChange={(e) => set('purpose', e.target.value)}>
              {Object.entries(PURPOSE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Preço (R$)" error={errors.price} hint="Deixe em branco para mostrar 'Preço sob consulta'.">
            <input value={priceText} onChange={(e) => setPriceText(e.target.value)} inputMode="decimal" placeholder="180.000" />
          </Field>
          <Field label="Situação no site">
            <select value={draft.status} onChange={(e) => set('status', e.target.value as PropertyDraft['status'])}>
              <option value="draft">{STATUS_LABELS.draft} (não aparece no site)</option>
              <option value="published">{STATUS_LABELS.published} (publicado)</option>
              <option value="sold">{STATUS_LABELS.sold}</option>
              <option value="rented">{STATUS_LABELS.rented}</option>
              <option value="archived">{STATUS_LABELS.archived}</option>
            </select>
          </Field>
          <Field label="Bairro">
            <input value={draft.neighborhood ?? ''} onChange={(e) => set('neighborhood', e.target.value)} maxLength={80} />
          </Field>
          <Field label="Cidade">
            <input value={draft.city ?? ''} onChange={(e) => set('city', e.target.value)} maxLength={80} />
          </Field>
          <div className="full counters">
            <Counter label="Quartos" value={draft.bedrooms} onChange={(n) => set('bedrooms', n)} />
            <Counter label="Suítes" value={draft.suites} onChange={(n) => set('suites', n)} />
            <Counter label="Banheiros" value={draft.bathrooms} onChange={(n) => set('bathrooms', n)} />
            <Counter label="Vagas" value={draft.parking} onChange={(n) => set('parking', n)} />
          </div>
          <Field label="Área construída (m²)" error={errors.area}>
            <input value={areaText} onChange={(e) => setAreaText(e.target.value)} inputMode="decimal" placeholder="72" />
          </Field>
          <Field label="Descrição" full hint="Conte o que o imóvel tem de bom: cômodos, quintal, documentação, financiamento, proximidades.">
            <textarea rows={7} value={draft.description ?? ''} onChange={(e) => set('description', e.target.value)} maxLength={4000} />
          </Field>
        </div>
        <p className="muted" style={{ marginTop: 12, fontSize: 14.5 }}>
          O endereço exato não aparece no site, só o bairro e a cidade.
        </p>
      </form>

      {id ? (
        <Photos account={account} propertyId={id} />
      ) : (
        <p className="notice notice-info" style={{ marginTop: 24 }}>
          Salve o imóvel para adicionar as fotos.
        </p>
      )}

      <div className="savebar">
        <div className="wrap">
          <button className="btn" type="submit" form="imovel" disabled={saving}>
            {saving ? 'Salvando…' : id ? 'Salvar alterações' : 'Salvar e adicionar fotos'}
          </button>
        </div>
      </div>
    </>
  )
}

export default function PropertyEditor() {
  const { id } = useParams()
  const state = useManager()
  const navigate = useNavigate()
  useEffect(() => {
    document.title = 'Imóvel · Área do gerente · Legalize'
  }, [])
  useEffect(() => {
    if (state.status === 'signed-out' || state.status === 'no-access') navigate('/gerente', { replace: true })
  }, [state.status, navigate])
  return (
    <>
      <Header />
      <main className="wrap mgr">
        {state.status === 'ready' ? (
          <Editor key={id} account={state.account} userId={state.session.user.id} id={id && id !== 'novo' ? id : null} />
        ) : (
          <p className="muted">Carregando…</p>
        )}
      </main>
    </>
  )
}
