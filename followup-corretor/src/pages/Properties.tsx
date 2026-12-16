import { ArrowLeft, BedDouble, Car, House, ImagePlus, Plus, Ruler, Star, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useStore } from '../app/store.tsx'
import { Empty, Field, Loading, Photo as FadePhoto, Pills, Stepper } from '../components/ui.tsx'
import type { Photo, Property, PropertyInput, PropertyState } from '../data/types.ts'
import { brl, parseMoney, PROPERTY_STATES, PROPERTY_TYPES, STAGE_LABEL, TYPE_LABEL } from '../lib/followup.ts'

const MAX_PHOTOS = 15

export function Properties() {
  const { properties, interests, base } = useStore()
  const [state, setState] = useState<PropertyState | null>(null)
  if (!properties) return <Loading />
  const list = properties.filter((p) => !state || p.state === state)
  const count = (id: string) => interests.filter((i) => i.propertyId === id).length
  return (
    <div className="page page-wide">
      <header className="page-head">
        <h1>Imóveis</h1>
        <Link className="btn" to={`${base}/imoveis/novo`}>
          <Plus size={18} aria-hidden="true" /> Cadastrar imóvel
        </Link>
      </header>
      {properties.length === 0 ? (
        <Empty
          icon={<House size={28} />}
          title="Cadastre o que você tem para vender"
          action={
            <Link className="btn" to={`${base}/imoveis/novo`}>
              <Plus size={18} aria-hidden="true" /> Cadastrar imóvel
            </Link>
          }
        >
          Com o imóvel aqui, você liga cada cliente ao que ele quer e o nome do imóvel entra sozinho nas mensagens.
        </Empty>
      ) : (
        <>
          <div className="filters">
            <Pills options={PROPERTY_STATES} value={state} onChange={setState} label="Filtrar por situação" allowEmpty />
          </div>
          {list.length === 0 ? (
            <p className="muted">Nenhum imóvel nesta situação.</p>
          ) : (
            <ul className="prop-grid">
              {list.map((p) => (
                <li key={p.id}>
                  <Link to={`${base}/imoveis/${p.id}`} className="prop-card">
                    <Cover property={p} />
                    <span className="prop-body">
                      <span className="prop-title">{p.title}</span>
                      <span className="prop-place">{[p.neighborhood, p.city].filter(Boolean).join(', ') || TYPE_LABEL[p.type]}</span>
                      <span className="prop-price">{p.price ? brl(p.price) : 'Valor a combinar'}</span>
                      <span className="prop-facts">
                        {p.bedrooms > 0 && (
                          <span>
                            <BedDouble size={15} aria-hidden="true" /> {p.bedrooms}
                          </span>
                        )}
                        {p.parking > 0 && (
                          <span>
                            <Car size={15} aria-hidden="true" /> {p.parking}
                          </span>
                        )}
                        {p.area ? (
                          <span>
                            <Ruler size={15} aria-hidden="true" /> {p.area} m²
                          </span>
                        ) : null}
                        {count(p.id) > 0 && <span className="prop-leads">{count(p.id) === 1 ? '1 interessado' : `${count(p.id)} interessados`}</span>}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

export function Cover({ property, large }: { property: Pick<Property, 'cover' | 'type' | 'state' | 'title'>; large?: boolean }) {
  return (
    <span className={`cover${large ? ' cover-large' : ''}`}>
      {property.cover ? (
        <FadePhoto src={property.cover} alt="" loading="lazy" />
      ) : (
        <span className="cover-blank" aria-hidden="true">
          <House size={large ? 40 : 30} />
          <span>{TYPE_LABEL[property.type] ?? 'Imóvel'}</span>
        </span>
      )}
      {property.state !== 'disponivel' && <span className={`state-tag state-${property.state}`}>{property.state === 'reservado' ? 'Reservado' : 'Vendido'}</span>}
    </span>
  )
}

const EMPTY: PropertyInput = {
  title: '',
  type: 'casa',
  purpose: 'venda',
  neighborhood: null,
  city: null,
  price: null,
  bedrooms: 0,
  bathrooms: 0,
  parking: 0,
  area: null,
  notes: null,
  state: 'disponivel',
}

export function PropertyPage() {
  const { id } = useParams()
  const { properties, profile } = useStore()
  if (id && !properties) return <Loading />
  const property = id ? properties?.find((p) => p.id === id) : undefined
  if (id && !property)
    return (
      <div className="page">
        <p className="notice">Imóvel não encontrado.</p>
      </div>
    )
  return <PropertyEditor key={property?.id ?? 'novo'} property={property ?? null} defaultCity={profile?.city ?? null} />
}

function PropertyEditor({ property, defaultCity }: { property: Property | null; defaultCity: string | null }) {
  const { repo, base, run, reload, interests, leads } = useStore()
  const navigate = useNavigate()
  const [form, setForm] = useState<PropertyInput>(() => (property ? { ...property } : { ...EMPTY, city: defaultCity?.split('/')[0] ?? null }))
  const [priceText, setPriceText] = useState(property?.price ? property.price.toLocaleString('pt-BR') : '')
  const [areaText, setAreaText] = useState(property?.area ? String(property.area) : '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [pending, setPending] = useState<{ file: File; url: string }[]>([])
  const set = <K extends keyof PropertyInput>(k: K, v: PropertyInput[K]) => setForm((f) => ({ ...f, [k]: v }))

  useEffect(() => () => pending.forEach((p) => URL.revokeObjectURL(p.url)), [pending])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (form.title.trim().length < 3) errs.title = 'Dê um nome ao imóvel. Ex.: Casa 3 quartos no Centro'
    const price = priceText.trim() ? parseMoney(priceText) : null
    if (priceText.trim() && price == null) errs.price = 'Valor inválido. Ex.: 250.000'
    const area = areaText.trim() ? Number(areaText.replace(',', '.')) : null
    if (areaText.trim() && (!area || area <= 0 || area > 1e6)) errs.area = 'Área inválida.'
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    const input = { ...form, price, area }
    let newId: string | null = null
    const ok = await run(async () => {
      if (property) await repo.updateProperty(property.id, input)
      else {
        newId = (await repo.createProperty(input)).id
        for (const p of pending) await repo.addPhoto(newId, p.file)
      }
      await reload(['properties'])
    }, property ? 'Imóvel salvo.' : 'Imóvel cadastrado.')
    setSaving(false)
    if (ok && newId) {
      setPending([])
      navigate(`${base}/imoveis/${newId}`, { replace: true })
    }
  }

  async function remove() {
    if (!property || !window.confirm(`Apagar "${property.title}" e as fotos dele?`)) return
    const ok = await run(async () => {
      await repo.deleteProperty(property.id)
      await reload(['properties', 'interests'])
    }, 'Imóvel apagado.')
    if (ok) navigate(`${base}/imoveis`, { replace: true })
  }

  const interested = useMemo(() => {
    if (!property || !leads) return []
    const ids = new Set(interests.filter((i) => i.propertyId === property.id).map((i) => i.leadId))
    return leads.filter((l) => ids.has(l.id))
  }, [property, leads, interests])

  return (
    <div className="page page-narrow">
      <Link className="back" to={`${base}/imoveis`}>
        <ArrowLeft size={18} aria-hidden="true" /> Imóveis
      </Link>
      <header className="page-head">
        <h1>{property ? property.title : 'Cadastrar imóvel'}</h1>
      </header>

      {property ? (
        <Photos property={property} />
      ) : (
        <PendingPhotos pending={pending} setPending={setPending} />
      )}

      <form className="card form-grid" onSubmit={(e) => void submit(e)} noValidate>
        <Field label="Título" error={errors.title} hint="Como você chama esse imóvel com o cliente." full>
          <input value={form.title} onChange={(e) => set('title', e.target.value)} maxLength={120} placeholder="Casa 3 quartos com quintal" required />
        </Field>
        <Field label="Tipo">
          <select value={form.type} onChange={(e) => set('type', e.target.value)}>
            {PROPERTY_TYPES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Para">
          <select value={form.purpose} onChange={(e) => set('purpose', e.target.value as PropertyInput['purpose'])}>
            <option value="venda">Venda</option>
            <option value="aluguel">Aluguel</option>
          </select>
        </Field>
        <Field label="Bairro">
          <input value={form.neighborhood ?? ''} onChange={(e) => set('neighborhood', e.target.value || null)} maxLength={80} />
        </Field>
        <Field label="Cidade">
          <input value={form.city ?? ''} onChange={(e) => set('city', e.target.value || null)} maxLength={80} />
        </Field>
        <Field label="Valor (R$)" error={errors.price} hint="Em branco: valor a combinar.">
          <input value={priceText} onChange={(e) => setPriceText(e.target.value)} inputMode="decimal" placeholder="250.000" />
        </Field>
        <Field label="Área (m²)" error={errors.area}>
          <input value={areaText} onChange={(e) => setAreaText(e.target.value)} inputMode="decimal" placeholder="120" />
        </Field>
        <div className="steppers field-full">
          <Stepper label="Quartos" value={form.bedrooms} onChange={(n) => set('bedrooms', n)} />
          <Stepper label="Banheiros" value={form.bathrooms} onChange={(n) => set('bathrooms', n)} />
          <Stepper label="Vagas" value={form.parking} onChange={(n) => set('parking', n)} />
        </div>
        <div className="field field-full">
          <span className="field-label">Situação</span>
          <Pills options={PROPERTY_STATES} value={form.state} onChange={(v) => v && set('state', v)} label="Situação" />
        </div>
        <Field label="Observações" full hint="Só você vê. Documentação, chaves, proprietário, condições.">
          <textarea rows={3} value={form.notes ?? ''} onChange={(e) => set('notes', e.target.value || null)} maxLength={4000} />
        </Field>
        <div className="form-actions field-full">
          <button className="btn" disabled={saving}>
            {saving ? 'Salvando…' : property ? 'Salvar imóvel' : pending.length ? `Cadastrar com ${pending.length} ${pending.length === 1 ? 'foto' : 'fotos'}` : 'Cadastrar imóvel'}
          </button>
          {property && (
            <button type="button" className="btn btn-danger-quiet" onClick={() => void remove()}>
              <Trash2 size={17} aria-hidden="true" /> Apagar
            </button>
          )}
        </div>
      </form>

      {property && (
        <section className="card" aria-labelledby="interessados">
          <h2 id="interessados" className="card-title">
            Clientes interessados
          </h2>
          {interested.length === 0 ? (
            <p className="muted">Ninguém ligado a este imóvel ainda. Na ficha do cliente, marque os imóveis que interessam a ele.</p>
          ) : (
            <ul className="mini-list">
              {interested.map((l) => (
                <li key={l.id}>
                  <Link to={`${base}/contatos/${l.id}`}>
                    <span className="mini-name">{l.name}</span>
                    <span className="mini-stage">{STAGE_LABEL[l.stage]}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

function PendingPhotos({ pending, setPending }: { pending: { file: File; url: string }[]; setPending: (p: { file: File; url: string }[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const add = (files: FileList | null) => {
    if (!files) return
    const next = [...pending, ...Array.from(files).slice(0, MAX_PHOTOS - pending.length).map((file) => ({ file, url: URL.createObjectURL(file) }))]
    setPending(next)
    if (input.current) input.current.value = ''
  }
  return (
    <section className="card" aria-labelledby="fotos">
      <h2 id="fotos" className="card-title">
        Fotos
      </h2>
      <p className="muted">A primeira vira a capa. Pode escolher direto da galeria do celular: as fotos são reduzidas antes de enviar.</p>
      <ul className="photo-grid">
        {pending.map((p, i) => (
          <li key={p.url}>
            <img src={p.url} alt={`Foto ${i + 1}`} />
            {i === 0 && <span className="cover-flag">Capa</span>}
            <button type="button" className="photo-x" onClick={() => setPending(pending.filter((x) => x !== p))} aria-label={`Tirar foto ${i + 1}`}>
              ×
            </button>
          </li>
        ))}
        {pending.length < MAX_PHOTOS && (
          <li>
            <label className="photo-add">
              <ImagePlus size={26} aria-hidden="true" />
              Adicionar fotos
              <input ref={input} type="file" accept="image/*" multiple className="sr-only" onChange={(e) => add(e.target.files)} />
            </label>
          </li>
        )}
      </ul>
    </section>
  )
}

function Photos({ property }: { property: Property }) {
  const { repo, run, reload } = useStore()
  const [photos, setPhotos] = useState<Photo[] | null>(null)
  const [busy, setBusy] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const refresh = async () => setPhotos(await repo.listPhotos(property.id))
  useEffect(() => {
    void refresh()
  }, [property.id])

  async function add(files: FileList | null) {
    if (!files?.length || !photos) return
    const list = Array.from(files).slice(0, MAX_PHOTOS - photos.length)
    for (const [i, f] of list.entries()) {
      setBusy(`Enviando ${i + 1} de ${list.length}…`)
      const ok = await run(() => repo.addPhoto(property.id, f))
      if (!ok) break
    }
    setBusy('')
    if (input.current) input.current.value = ''
    await refresh()
    await reload(['properties'])
  }
  const act = async (fn: () => Promise<void>, done: string) => {
    if (await run(fn, done)) {
      await refresh()
      await reload(['properties'])
    }
  }

  return (
    <section className="card" aria-labelledby="fotos">
      <h2 id="fotos" className="card-title">
        Fotos <span className="muted">{photos ? `${photos.length} de ${MAX_PHOTOS}` : ''}</span>
      </h2>
      {!photos ? (
        <Loading />
      ) : (
        <ul className="photo-grid">
          {photos.map((ph, i) => (
            <li key={ph.id}>
              <FadePhoto src={ph.thumb} alt={`Foto ${i + 1}`} loading="lazy" />
              {ph.isCover ? (
                <span className="cover-flag">Capa</span>
              ) : (
                <button type="button" className="photo-cover" onClick={() => void act(() => repo.setCover(property.id, ph), 'Capa trocada.')} aria-label={`Usar foto ${i + 1} como capa`}>
                  <Star size={15} aria-hidden="true" /> Tornar capa
                </button>
              )}
              <button
                type="button"
                className="photo-x"
                onClick={() => window.confirm('Apagar esta foto?') && void act(() => repo.deletePhoto(property.id, ph), 'Foto apagada.')}
                aria-label={`Apagar foto ${i + 1}`}
              >
                ×
              </button>
            </li>
          ))}
          {photos.length < MAX_PHOTOS && (
            <li>
              <label className={`photo-add${busy ? ' is-busy' : ''}`} aria-disabled={Boolean(busy)}>
                <ImagePlus size={26} aria-hidden="true" />
                {busy || 'Adicionar fotos'}
                <input ref={input} type="file" accept="image/*" multiple className="sr-only" disabled={Boolean(busy)} onChange={(e) => void add(e.target.files)} />
              </label>
            </li>
          )}
        </ul>
      )}
    </section>
  )
}
