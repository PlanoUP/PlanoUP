import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Header } from '../components/Layout'
import { useManager } from '../components/useManager'
import { SITE } from '../config'
import { brl } from '../lib/format'
import { listProperties, setStatus, signIn, signOut, type Account, type ManagerProperty } from '../lib/managerApi'

export const STATUS_LABELS: Record<ManagerProperty['status'], string> = {
  draft: 'Rascunho',
  published: 'No site',
  sold: 'Vendido',
  rented: 'Alugado',
  archived: 'Arquivado',
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!email.includes('@') || !password) return setError('Preencha e-mail e senha.')
    setBusy(true)
    try {
      await signIn(email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível entrar.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="login">
      <h1>Área do gerente</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        Entre com o mesmo e-mail e senha da sua conta na Impulsigo para cadastrar e publicar imóveis.
      </p>
      <form className="form" onSubmit={(e) => void submit(e)} noValidate>
        <label className="field">
          E-mail
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="field">
          Senha
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p className="notice notice-error">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
        <a className="link" href={SITE.resetPasswordUrl} target="_blank" rel="noreferrer">
          Esqueci minha senha
        </a>
      </form>
    </div>
  )
}

function PropertyList({ account }: { account: Account }) {
  const [items, setItems] = useState<ManagerProperty[] | null>(null)
  const [view, setView] = useState<'active' | 'archived'>('active')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  const reload = useCallback(() => {
    listProperties(account)
      .then(setItems)
      .catch((e: Error) => setError(e.message))
  }, [account])
  useEffect(reload, [reload])

  async function change(p: ManagerProperty, status: ManagerProperty['status']) {
    setBusy(p.id)
    setError('')
    try {
      await setStatus(account, p.id, status)
      reload()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Não foi possível alterar.')
    } finally {
      setBusy(null)
    }
  }

  const shown = (items ?? []).filter((p) => (view === 'archived' ? p.status === 'archived' : p.status !== 'archived'))
  const onSite = (items ?? []).filter((p) => p.status === 'published').length

  return (
    <>
      <div className="mgr-head">
        <div>
          <h1>Seus imóveis</h1>
          <p className="muted">{items ? `${onSite} no site agora` : 'Carregando…'}</p>
        </div>
        <Link className="btn" to="/gerente/imovel/novo">
          Cadastrar imóvel
        </Link>
      </div>
      {error && <p className="notice notice-error">{error}</p>}
      <div className="tabs" role="group" aria-label="Filtrar imóveis">
        <button type="button" aria-pressed={view === 'active'} onClick={() => setView('active')}>
          Ativos
        </button>
        <button type="button" aria-pressed={view === 'archived'} onClick={() => setView('archived')}>
          Arquivados
        </button>
      </div>
      {items && shown.length === 0 && (
        <div className="panel-box">
          <h2>{view === 'archived' ? 'Nenhum imóvel arquivado.' : 'Nenhum imóvel cadastrado ainda.'}</h2>
          {view === 'active' && (
            <p style={{ marginTop: 8 }}>
              Cadastre o primeiro: título, preço, local e fotos. Enquanto não houver imóvel publicado, o site mostra "Novos imóveis em breve".
            </p>
          )}
        </div>
      )}
      <ul className="rows">
        {shown.map((p) => (
          <li key={p.id}>
            {p.cover_image_url ? <img className="rows-thumb" src={p.cover_image_url} alt="" loading="lazy" /> : <span className="rows-thumb" />}
            <div>
              <span className="rows-title">{p.title}</span>
              <span className={`badge badge-${p.status}`}>{STATUS_LABELS[p.status]}</span>
              <p className="rows-meta">
                {brl(p.price)}
                {p.neighborhood || p.city ? `, ${[p.neighborhood, p.city].filter(Boolean).join(', ')}` : ''}
              </p>
            </div>
            <div className="rows-actions">
              <Link className="btn btn-ghost btn-small" to={`/gerente/imovel/${p.id}`}>
                Editar
              </Link>
              {p.status === 'published' ? (
                <button className="btn btn-ghost btn-small" type="button" disabled={busy === p.id} onClick={() => void change(p, 'draft')}>
                  Tirar do site
                </button>
              ) : p.status !== 'archived' ? (
                <button className="btn btn-small" type="button" disabled={busy === p.id} onClick={() => void change(p, 'published')}>
                  Publicar
                </button>
              ) : null}
              {p.status === 'archived' ? (
                <button className="btn btn-ghost btn-small" type="button" disabled={busy === p.id} onClick={() => void change(p, 'draft')}>
                  Restaurar
                </button>
              ) : (
                <button className="link" type="button" disabled={busy === p.id} onClick={() => void change(p, 'archived')}>
                  Arquivar
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

export default function Manager() {
  const state = useManager()
  useEffect(() => {
    document.title = 'Área do gerente · Legalize'
  }, [])
  return (
    <>
      <Header />
      <main className="wrap mgr">
        {state.status === 'loading' && <p className="muted">Carregando…</p>}
        {state.status === 'offline' && <p className="notice notice-error">Área do gerente indisponível: o site está sem conexão com o banco.</p>}
        {state.status === 'signed-out' && <Login />}
        {state.status === 'no-access' && (
          <div className="login">
            <h1>Sem acesso</h1>
            <p style={{ margin: '8px 0 20px' }}>
              A conta {state.session.user.email} não faz parte da Legalize. Entre com a conta da Legalize na Impulsigo.
            </p>
            <button className="btn" type="button" onClick={() => void signOut()}>
              Sair
            </button>
          </div>
        )}
        {state.status === 'ready' && (
          <>
            <PropertyList account={state.account} />
            <div className="panel-box">
              <h2>Contatos e funil de vendas</h2>
              <p style={{ margin: '8px 0 16px' }}>
                Os pedidos de contato e de visita feitos neste site chegam no seu CRM da Impulsigo, em Contatos.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
                <a className="btn btn-ghost btn-small" href={SITE.panelUrl} target="_blank" rel="noreferrer">
                  Abrir o CRM
                </a>
                <button className="link" type="button" onClick={() => void signOut()}>
                  Sair da área do gerente
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </>
  )
}
