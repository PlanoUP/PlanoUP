import { UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { useAuth } from '@/auth/context'
import { ImpulsigoLogo } from '@/components/ui/ImpulsigoLogo'
import { PlatformMark } from '@/components/ui/PlatformMark'
import { usePageTitle } from '@/hooks/usePageTitle'
import { PLAN_KEY, signUp } from '@/onboarding/accountApi'

const field =
  'mt-1.5 h-12 w-full rounded-xl border border-navy-950/15 bg-white px-4 text-[16px] text-navy-950 outline-none focus:border-navy-800 focus:ring-2 focus:ring-navy-800/15'

/** Criar acesso: e-mail e senha. A conta (plano, perfil) é configurada no primeiro acesso ao painel. */
export default function Signup() {
  usePageTitle('Criar conta', 'Impulsigo')
  const auth = useAuth()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ name: '', email: '', password: '', accept: false })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)

  const plan = params.get('plano')
  if (plan) {
    try {
      localStorage.setItem(PLAN_KEY, plan)
    } catch {
      /* opcional */
    }
  }
  if (auth.status === 'signed_in') return <Navigate to="/dashboard" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (form.name.trim().length < 2) return setError('Informe seu nome.')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return setError('Informe um e-mail válido.')
    if (form.password.length < 8 || !/[a-zA-Z]/.test(form.password) || !/\d/.test(form.password))
      return setError('A senha precisa de pelo menos 8 caracteres, com letras e números.')
    if (!form.accept) return setError('Para continuar, aceite os termos de uso e a política de privacidade.')
    setBusy(true)
    setError('')
    try {
      const { needsConfirmation } = await signUp(form)
      if (needsConfirmation) setSent(true)
      else await auth.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar o acesso.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-sand px-4 py-10">
      <div className="w-full max-w-[420px]">
        <div className="flex justify-center">
          <ImpulsigoLogo to="/inicio" subtitle="Presença digital para profissionais" />
        </div>
        <div className="mt-8 rounded-3xl bg-white p-6 shadow-card sm:p-8">
          <h1 className="font-display text-[24px] font-bold tracking-[-0.02em] text-navy-950">Criar sua conta</h1>
          <p className="mt-1 text-[14.5px] text-slate">Leva 2 minutos. Nada é cobrado agora: a ativação acontece depois da confirmação do plano com a Impulsigo.</p>

          {sent ? (
            <p role="status" className="mt-6 rounded-2xl bg-tour/10 p-4 text-[15px] leading-relaxed text-navy-950">
              Enviamos um link de confirmação para <strong>{form.email}</strong>. Abra o e-mail, confirme e entre no painel para terminar a configuração.
            </p>
          ) : (
            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              <label className="block text-[14px] font-semibold text-navy-950">
                Seu nome
                <input autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={120} className={field} />
              </label>
              <label className="block text-[14px] font-semibold text-navy-950">
                E-mail
                <input type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={field} />
              </label>
              <label className="block text-[14px] font-semibold text-navy-950">
                Senha
                <input type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={field} />
                <span className="mt-1 block text-[12.5px] font-normal text-slate">Mínimo de 8 caracteres, com letras e números.</span>
              </label>
              <label className="flex items-start gap-2.5 text-[13.5px] text-slate">
                <input type="checkbox" checked={form.accept} onChange={(e) => setForm({ ...form, accept: e.target.checked })} className="mt-1 size-4 accent-navy-800" />
                <span>
                  Li e aceito os{' '}
                  <a href="/termos" target="_blank" rel="noreferrer" className="font-semibold text-navy-800 underline">
                    termos de uso
                  </a>{' '}
                  e a{' '}
                  <a href="/politica-de-privacidade" target="_blank" rel="noreferrer" className="font-semibold text-navy-800 underline">
                    política de privacidade
                  </a>
                  .
                </span>
              </label>
              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={busy || auth.status === 'loading' || auth.status === 'disabled'}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-950 text-[15px] font-semibold text-white transition-colors hover:bg-navy-800 disabled:opacity-60"
              >
                <UserPlus className="size-4" aria-hidden="true" />
                {busy ? 'Criando…' : 'Criar conta'}
              </button>
              <p className="text-center text-[14px] text-slate">
                Já tem conta?{' '}
                <Link to="/entrar" className="font-semibold text-navy-800 underline">
                  Entrar
                </Link>
              </p>
            </form>
          )}
        </div>
        <p className="mt-6 text-center">
          <PlatformMark />
        </p>
      </div>
    </main>
  )
}
