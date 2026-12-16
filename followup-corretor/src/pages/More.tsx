import { ChartColumn, Download, FlaskConical, Globe, LifeBuoy, LogOut, Smartphone, Sparkles, UserRound } from 'lucide-react'
import { supportLink } from '../config.ts'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useStore } from '../app/store.tsx'
import { Field, Loading } from '../components/ui.tsx'
import { EXAMPLE_PHOTOS, EXAMPLE_PROPERTIES, examplePhoto, exampleLeads } from '../data/examples.ts'
import type { Profile } from '../data/types.ts'
import { formatPhone, isoToDateInput, normalizePhone, STAGE_LABEL, TEMPERATURES, toCsv, TYPE_LABEL } from '../lib/followup.ts'
import { supabase } from '../lib/supabase.ts'

export function More() {
  const { base, pro } = useStore()
  return (
    <div className="page page-narrow">
      <header className="page-head">
        <h1>Mais</h1>
      </header>
      <Link to={`${base}/painel`} className="card more-link">
        <ChartColumn size={22} aria-hidden="true" />
        <span>
          Painel
          <small>Contatos por etapa, taxa de resposta e imóveis ativos.</small>
        </span>
      </Link>
      <Link to={`${base}/site`} className="card more-link more-link-site">
        <Globe size={22} aria-hidden="true" />
        <span>
          Meu site {!pro && <span className="plan-badge is-pro">Pro</span>}
          <small>{pro ? 'Seu site de corretor com os imóveis, e os contatos que chegam por ele.' : 'Site de corretor com seus imóveis e captação de contatos. Disponível no Pro.'}</small>
        </span>
      </Link>
      <a href={supportLink('Olá! Preciso de ajuda com o Follow-up do Corretor.', pro)} target="_blank" rel="noreferrer" className="card more-link more-link-site">
        <LifeBuoy size={22} aria-hidden="true" />
        <span>
          Suporte no WhatsApp {pro && <span className="plan-badge is-pro">prioridade</span>}
          <small>{pro ? 'Clientes Pro são atendidos primeiro.' : 'Tire dúvidas e peça ajuda.'}</small>
        </span>
      </a>
      <ProfileCard />
      <ExportCard />
      <ExamplesCard />
      <InstallCard />
      <SoonCard />
      <AccountCard />
    </div>
  )
}

function ProfileCard() {
  const { profile, repo, run, reload } = useStore()
  const [p, setP] = useState<Profile | null>(profile)
  const [phone, setPhone] = useState(formatPhone(profile?.whatsapp ?? null))
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => {
    setP(profile)
    setPhone(formatPhone(profile?.whatsapp ?? null))
  }, [profile])
  if (!p) return <Loading />

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!p) return
    const wa = phone.trim() ? normalizePhone(phone) : null
    if (phone.trim() && !wa) return setErr('Use DDD e número.')
    if (p.name.trim().length < 2) return setErr('Informe seu nome.')
    setErr('')
    setBusy(true)
    await run(async () => {
      await repo.saveProfile({ ...p, whatsapp: wa })
      await reload(['profile'])
    }, 'Perfil salvo.')
    setBusy(false)
  }
  async function photo(files: FileList | null) {
    const f = files?.[0]
    if (!f || !p) return
    setBusy(true)
    await run(async () => {
      const url = await repo.uploadProfilePhoto(f)
      await repo.saveProfile({ ...p, photo: url })
      await reload(['profile'])
    }, 'Foto atualizada.')
    setBusy(false)
  }

  return (
    <section className="card" aria-labelledby="perfil">
      <h2 id="perfil" className="card-title">
        Seu perfil
      </h2>
      <form className="form-grid" onSubmit={(e) => void save(e)} noValidate>
        <div className="avatar-row field-full">
          <span className="avatar">{p.photo ? <img src={p.photo} alt="" /> : <UserRound size={30} aria-hidden="true" />}</span>
          <label className="btn btn-quiet btn-small">
            {p.photo ? 'Trocar foto' : 'Enviar foto'}
            <input ref={file} type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => void photo(e.target.files)} />
          </label>
        </div>
        <Field label="Nome" full>
          <input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} maxLength={120} />
        </Field>
        <Field label="WhatsApp" hint="Usado no seu nome nas mensagens e no futuro site.">
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="(84) 99999-0000" />
        </Field>
        <Field label="CRECI (opcional)">
          <input value={p.creci ?? ''} onChange={(e) => setP({ ...p, creci: e.target.value || null })} maxLength={20} />
        </Field>
        <Field label="Cidade onde atua" full>
          <input value={p.city ?? ''} onChange={(e) => setP({ ...p, city: e.target.value || null })} maxLength={80} placeholder="Natal/RN" />
        </Field>
        {err && <p className="field-msg field-full">{err}</p>}
        <div className="form-actions field-full">
          <button className="btn" disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar perfil'}
          </button>
        </div>
      </form>
    </section>
  )
}

function download(name: string, content: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function ExportCard() {
  const { leads, properties, interests, toast } = useStore()
  const day = isoToDateInput(new Date().toISOString())
  const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '')
  const exportLeads = () => {
    if (!leads) return
    const titles = new Map((properties ?? []).map((p) => [p.id, p.title]))
    const rows = leads.map((l) => [
      l.name,
      formatPhone(l.phone),
      l.source,
      STAGE_LABEL[l.stage],
      TEMPERATURES.find((t) => t.id === l.temperature)?.label ?? '',
      l.value,
      fmt(l.nextAt),
      fmt(l.lastContactAt),
      interests
        .filter((i) => i.leadId === l.id)
        .map((i) => titles.get(i.propertyId))
        .filter(Boolean)
        .join(' | '),
      l.notes,
      fmt(l.createdAt),
    ])
    download(
      `contatos-${day}.csv`,
      toCsv(['Nome', 'WhatsApp', 'Origem', 'Etapa', 'Temperatura', 'Valor potencial', 'Próximo contato', 'Último contato', 'Imóveis de interesse', 'Observações', 'Cadastrado em'], rows),
    )
    toast(`${leads.length} contatos exportados.`)
  }
  const exportProps = () => {
    if (!properties) return
    const rows = properties.map((p) => [
      p.title,
      TYPE_LABEL[p.type] ?? p.type,
      p.purpose === 'venda' ? 'Venda' : 'Aluguel',
      p.neighborhood,
      p.city,
      p.price,
      p.bedrooms,
      p.bathrooms,
      p.parking,
      p.area,
      p.state === 'disponivel' ? 'Disponível' : p.state === 'reservado' ? 'Reservado' : 'Vendido',
      interests.filter((i) => i.propertyId === p.id).length,
      p.notes,
    ])
    download(`imoveis-${day}.csv`, toCsv(['Título', 'Tipo', 'Para', 'Bairro', 'Cidade', 'Valor', 'Quartos', 'Banheiros', 'Vagas', 'Área (m²)', 'Situação', 'Interessados', 'Observações'], rows))
    toast(`${properties.length} imóveis exportados.`)
  }
  return (
    <section className="card" aria-labelledby="exportar">
      <h2 id="exportar" className="card-title">
        Exportar planilha
      </h2>
      <p className="muted">Os dados são seus. Baixe quando quiser: abre no Excel e no Google Planilhas.</p>
      <div className="btn-row">
        <button type="button" className="btn btn-quiet" onClick={exportLeads} disabled={!leads?.length}>
          <Download size={17} aria-hidden="true" /> Contatos {leads ? `(${leads.length})` : ''}
        </button>
        <button type="button" className="btn btn-quiet" onClick={exportProps} disabled={!properties?.length}>
          <Download size={17} aria-hidden="true" /> Imóveis {properties ? `(${properties.length})` : ''}
        </button>
      </div>
    </section>
  )
}

function ExamplesCard() {
  const { repo, run, reload, leads, properties } = useStore()
  const [busy, setBusy] = useState(false)
  if (repo.demo) return null
  const has = Boolean(leads?.some((l) => l.example) || properties?.some((p) => p.example))
  const load = async () => {
    setBusy(true)
    await run(async () => {
      const created = []
      for (const [i, p] of EXAMPLE_PROPERTIES.entries())
        created.push(await repo.createProperty(p, true, `${window.location.origin}${examplePhoto(EXAMPLE_PHOTOS[i][0], true)}`))
      for (const l of exampleLeads(new Date())) {
        const { interest, lastDays, ...input } = l
        void lastDays
        const lead = await repo.createLead(input, true)
        for (const idx of interest) await repo.setInterest(lead.id, created[idx].id, true)
      }
      await reload(['leads', 'properties', 'interests'])
    }, 'Exemplos carregados. Eles têm "(exemplo)" no nome.')
    setBusy(false)
  }
  const remove = async () => {
    if (!window.confirm('Apagar todos os contatos e imóveis de exemplo? Seus dados reais não são tocados.')) return
    setBusy(true)
    await run(async () => {
      await repo.removeExamples()
      await reload(['leads', 'properties', 'interests'])
    }, 'Exemplos removidos.')
    setBusy(false)
  }
  return (
    <section className="card" id="exemplos" aria-labelledby="exemplos-t">
      <h2 id="exemplos-t" className="card-title">
        Dados de exemplo
      </h2>
      <p className="muted">Quer treinar antes? Carregue 8 contatos e 3 imóveis fictícios. Depois, remova com um toque.</p>
      <div className="btn-row">
        {!has ? (
          <button type="button" className="btn btn-quiet" onClick={() => void load()} disabled={busy}>
            <FlaskConical size={17} aria-hidden="true" /> {busy ? 'Carregando…' : 'Carregar exemplos'}
          </button>
        ) : (
          <button type="button" className="btn btn-danger-quiet" onClick={() => void remove()} disabled={busy}>
            {busy ? 'Removendo…' : 'Remover exemplos'}
          </button>
        )}
      </div>
    </section>
  )
}

interface InstallEvent extends Event {
  prompt: () => Promise<void>
}
function InstallCard() {
  const [evt, setEvt] = useState<InstallEvent | null>(null)
  const standalone = typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches
  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault()
      setEvt(e as InstallEvent)
    }
    window.addEventListener('beforeinstallprompt', on)
    return () => window.removeEventListener('beforeinstallprompt', on)
  }, [])
  if (standalone) return null
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return (
    <section className="card" aria-labelledby="instalar">
      <h2 id="instalar" className="card-title">
        Instalar no celular
      </h2>
      {evt ? (
        <>
          <p className="muted">Coloque o app na tela inicial e abra em tela cheia, como um aplicativo.</p>
          <button type="button" className="btn" onClick={() => void evt.prompt().then(() => setEvt(null))}>
            <Smartphone size={18} aria-hidden="true" /> Instalar app
          </button>
        </>
      ) : ios ? (
        <p className="muted">No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".</p>
      ) : (
        <p className="muted">No Chrome do celular, toque no menu (⋮) e depois em "Instalar app" ou "Adicionar à tela inicial".</p>
      )}
    </section>
  )
}

function SoonCard() {
  return (
    <section className="card soon" aria-labelledby="embreve">
      <h2 id="embreve" className="card-title">
        Em breve
      </h2>
      <ul className="soon-list">
        <li aria-disabled="true">
          <Sparkles size={20} aria-hidden="true" />
          <span>
            ImpulsiGo completo
            <small>Site, CRM e ferramentas de divulgação em um plano mensal. Ainda não disponível por aqui.</small>
          </span>
        </li>
      </ul>
    </section>
  )
}

function AccountCard() {
  const { repo } = useStore()
  const navigate = useNavigate()
  if (repo.demo)
    return (
      <section className="card" aria-labelledby="conta">
        <h2 id="conta" className="card-title">
          Gostou?
        </h2>
        <p className="muted">Na sua conta, tudo fica salvo e só você vê. Pagamento único, sem mensalidade.</p>
        <a className="btn" href="/#planos">
          Ver os planos
        </a>
      </section>
    )
  const out = async () => {
    await supabase?.auth.signOut()
    navigate('/entrar', { replace: true })
  }
  return (
    <section className="card" aria-labelledby="conta">
      <h2 id="conta" className="card-title">
        Conta
      </h2>
      <p className="muted">Entrou como {repo.account().email}.</p>
      <button type="button" className="btn btn-quiet" onClick={() => void out()}>
        <LogOut size={17} aria-hidden="true" /> Sair
      </button>
    </section>
  )
}

