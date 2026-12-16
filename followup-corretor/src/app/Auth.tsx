import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { Brand } from '../components/Brand.tsx'
import { Field, Loading } from '../components/ui.tsx'
import { createFollowupAccount, loadAccount, SupabaseRepo } from '../data/supabaseRepo.ts'
import type { Account } from '../data/types.ts'
import { supportLink } from '../config.ts'
import { normalizePhone } from '../lib/followup.ts'
import { supabase } from '../lib/supabase.ts'
import { StoreProvider } from './store.tsx'

function useSession(): Session | null | undefined {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    if (!supabase) return setSession(null)
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

function AuthFrame({ title, children, foot }: { title: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-box">
        <Link to="/" className="auth-brand" aria-label="Página inicial">
          <Brand />
        </Link>
        <h1>{title}</h1>
        {children}
        {foot && <div className="auth-foot">{foot}</div>}
      </div>
    </div>
  )
}

const AUTH_ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, 'E-mail ou senha não conferem.'],
  [/already registered|already been registered|user already exists/i, 'Este e-mail já tem cadastro. Entre com sua senha.'],
  [/password should be at least|weak password/i, 'Use uma senha com pelo menos 8 caracteres.'],
  [/rate limit|too many/i, 'Muitas tentativas. Espere alguns minutos.'],
  [/email.*invalid|invalid.*email/i, 'Confira o e-mail.'],
  [/failed to fetch|network/i, 'Sem internet no momento.'],
]
const authMessage = (msg: string) => AUTH_ERRORS.find(([re]) => re.test(msg))?.[1] ?? 'Não deu certo. Tente de novo.'

export function Login() {
  const session = useSession()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  if (session) return <Navigate to="/app" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return setError('App sem conexão configurada.')
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    setBusy(false)
    if (error) return setError(authMessage(error.message))
    navigate('/app', { replace: true })
  }
  async function forgot() {
    if (!supabase) return
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Digite seu e-mail acima e toque de novo em "Esqueci a senha".')
    setError('')
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/redefinir-senha` })
    if (error) return setError(authMessage(error.message))
    setInfo('Se este e-mail tiver cadastro, você vai receber um link para criar uma senha nova.')
  }

  return (
    <AuthFrame
      title="Entrar"
      foot={
        <>
          Comprou agora? <Link to="/criar-conta">Criar minha conta</Link>
        </>
      }
    >
      <form className="stack" onSubmit={(e) => void submit(e)}>
        <Field label="E-mail">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </Field>
        <Field label="Senha">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
        </Field>
        {error && <p className="notice notice-error">{error}</p>}
        {info && <p className="notice">{info}</p>}
        <button className="btn btn-block" disabled={busy}>
          {busy ? 'Entrando…' : 'Entrar'}
        </button>
        <button type="button" className="link center" onClick={() => void forgot()}>
          Esqueci a senha
        </button>
      </form>
    </AuthFrame>
  )
}

/**
 * Cria a conta depois da compra. Padrão: o e-mail da compra libera o acesso (a Cakto avisa o app quando o
 * pagamento é aprovado). Alternativa: código de acesso manual. Se já estiver logado, só ativa.
 */
export function CreateAccount() {
  const session = useSession()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [useCode, setUseCode] = useState(Boolean(params.get('codigo')))
  const [code, setCode] = useState(params.get('codigo') ?? '')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [city, setCity] = useState('')
  const [email, setEmail] = useState(params.get('email') ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (session === undefined) return <Loading />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return setError('O app está sem conexão com o banco no momento. Fale com o suporte.')
    const wa = phone.trim() ? normalizePhone(phone) : null
    if (useCode && code.trim().length < 6) return setError('Digite o código de acesso.')
    if (name.trim().length < 2) return setError('Digite seu nome.')
    if (phone.trim() && !wa) return setError('Confira o WhatsApp: DDD e número.')
    if (!session && !/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Digite o e-mail usado na compra.')
    if (!session && password.length < 8) return setError('Crie uma senha com pelo menos 8 caracteres.')
    setBusy(true)
    setError('')
    try {
      if (!session) {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() } } })
        if (error && !/already/i.test(error.message)) throw new Error(authMessage(error.message))
        if (!data?.session) {
          const login = await supabase.auth.signInWithPassword({ email: email.trim(), password })
          if (login.error) throw new Error('Este e-mail já tem cadastro com outra senha. Entre com sua senha e depois ative o acesso.')
        }
      }
      const r = await createFollowupAccount(useCode ? code : null, name, wa, city || null)
      if (!r.ok) throw new Error(r.message)
      navigate('/app', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não deu certo. Tente de novo.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthFrame
      title={session ? 'Ativar seu acesso' : 'Criar minha conta'}
      foot={
        <>
          {session ? (
            <button type="button" className="link" onClick={() => void supabase?.auth.signOut()}>
              Usar outro e-mail
            </button>
          ) : (
            <>
              Já tem conta? <Link to="/entrar">Entrar</Link>
            </>
          )}
          <span className="auth-help">
            Precisa de ajuda?{' '}
            <a href={supportLink()} target="_blank" rel="noreferrer">
              Fale no WhatsApp
            </a>
          </span>
        </>
      }
    >
      <p className="muted">
        {session
          ? `Você está como ${session.user.email}. Se esse é o e-mail da compra, é só confirmar seus dados.`
          : 'Use o mesmo e-mail que você colocou no pagamento. A compra aprovada libera o acesso na hora.'}
      </p>
      <form className="stack" onSubmit={(e) => void submit(e)} noValidate>
        {!session && (
          <Field label="E-mail da compra">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
          </Field>
        )}
        <Field label="Seu nome">
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} required />
        </Field>
        <div className="two">
          <Field label="WhatsApp">
            <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="(84) 99999-0000" />
          </Field>
          <Field label="Cidade">
            <input value={city} onChange={(e) => setCity(e.target.value)} maxLength={80} placeholder="Natal/RN" />
          </Field>
        </div>
        {!session && (
          <Field label="Crie uma senha" hint="Pelo menos 8 caracteres.">
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
          </Field>
        )}
        {useCode ? (
          <Field label="Código de acesso" hint="Só se o suporte te passou um código.">
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          </Field>
        ) : (
          <button type="button" className="link" onClick={() => setUseCode(true)}>
            Recebi um código de acesso do suporte
          </button>
        )}
        {error && <p className="notice notice-error">{error}</p>}
        <button className="btn btn-block" disabled={busy}>
          {busy ? 'Liberando…' : session ? 'Ativar acesso' : 'Criar conta e entrar'}
        </button>
      </form>
    </AuthFrame>
  )
}

export function ResetPassword() {
  const session = useSession()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  if (session === undefined) return <Loading />
  if (!session)
    return (
      <AuthFrame title="Link expirado">
        <p className="muted">Este link não vale mais. Peça um novo em "Esqueci a senha".</p>
        <Link className="btn btn-block" to="/entrar">
          Ir para Entrar
        </Link>
      </AuthFrame>
    )
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (password.length < 8) return setError('Use pelo menos 8 caracteres.')
    setBusy(true)
    const { error } = await supabase!.auth.updateUser({ password })
    setBusy(false)
    if (error) return setError(authMessage(error.message))
    navigate('/app', { replace: true })
  }
  return (
    <AuthFrame title="Nova senha">
      <form className="stack" onSubmit={(e) => void submit(e)}>
        <Field label="Nova senha" hint="Pelo menos 8 caracteres.">
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
        </Field>
        {error && <p className="notice notice-error">{error}</p>}
        <button className="btn btn-block" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar senha'}
        </button>
      </form>
    </AuthFrame>
  )
}

/** Área logada: carrega a conta; sem conta, manda ativar com o código. */
export function AppGate({ children }: { children: ReactNode }) {
  const session = useSession()
  const [state, setState] = useState<{ account: Account | null; error: string | null; suspended?: boolean } | null>(null)
  useEffect(() => {
    if (!session) return
    let alive = true
    loadAccount()
      .then((r) => alive && setState({ account: r.account, error: null, suspended: r.suspended }))
      .catch((e) => alive && setState({ account: null, error: e instanceof Error ? e.message : 'Erro ao carregar a conta.' }))
    return () => {
      alive = false
    }
  }, [session])
  const repo = useMemo(() => (state?.account ? new SupabaseRepo(state.account) : null), [state?.account])
  if (session === undefined) return <Loading />
  if (!session) return <Navigate to="/entrar" replace />
  if (!state) return <Loading label="Abrindo sua conta…" />
  if (state.error)
    return (
      <AuthFrame title="Não deu para abrir">
        <p className="notice notice-error">{state.error}</p>
        <button type="button" className="btn btn-block" onClick={() => window.location.reload()}>
          Tentar de novo
        </button>
      </AuthFrame>
    )
  if (state.suspended)
    return (
      <AuthFrame title="Acesso suspenso">
        <p className="muted">O pedido desta conta foi reembolsado ou contestado, então o acesso foi suspenso. Se foi engano, fale com o suporte.</p>
        <a className="btn btn-block" href={supportLink('Olá! Meu acesso ao Follow-up do Corretor aparece como suspenso.')} target="_blank" rel="noreferrer">
          Falar com o suporte
        </a>
        <button type="button" className="link center" onClick={() => void supabase?.auth.signOut()}>
          Sair
        </button>
      </AuthFrame>
    )
  if (!repo) return <Navigate to="/criar-conta" replace />
  return (
    <StoreProvider repo={repo} base="/app">
      {children}
    </StoreProvider>
  )
}
