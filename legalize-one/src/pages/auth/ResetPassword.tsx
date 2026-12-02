import { KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '@/auth/context'
import { ImpulsigoLogo } from '@/components/ui/ImpulsigoLogo'
import { usePageTitle } from '@/hooks/usePageTitle'
import { requestPasswordReset } from '@/onboarding/accountApi'

const field =
  'mt-1.5 h-12 w-full rounded-xl border border-navy-950/15 bg-white px-4 text-[16px] text-navy-950 outline-none focus:border-navy-800 focus:ring-2 focus:ring-navy-800/15'

/**
 * Recuperar acesso. Sem sessão: pede o e-mail e envia o link. Pelo link do e-mail (sessão de
 * recuperação): define a nova senha.
 */
export default function ResetPassword() {
  usePageTitle('Recuperar acesso', 'Impulsigo')
  const auth = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<'idle' | 'sent' | 'done'>('idle')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const recovering = auth.status === 'signed_in'

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (recovering) {
        if (password.length < 8 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
          setError('A senha precisa de pelo menos 8 caracteres, com letras e números.')
          return
        }
        const result = await auth.changePassword(password)
        if (result.error) return setError(result.error)
        setStatus('done')
        setTimeout(() => navigate('/dashboard', { replace: true }), 1200)
      } else {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
          setError('Informe um e-mail válido.')
          return
        }
        await requestPasswordReset(email)
        setStatus('sent')
      }
    } catch {
      setError('Não foi possível concluir agora. Tente de novo em instantes.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-sand px-4 py-10">
      <div className="w-full max-w-[400px]">
        <div className="flex justify-center">
          <ImpulsigoLogo to="/inicio" subtitle="Presença digital para profissionais" />
        </div>
        <div className="mt-8 rounded-3xl bg-white p-6 shadow-card sm:p-8">
          <h1 className="font-display text-[24px] font-bold tracking-[-0.02em] text-navy-950">{recovering ? 'Nova senha' : 'Recuperar acesso'}</h1>
          {status === 'sent' ? (
            <p role="status" className="mt-4 rounded-2xl bg-tour/10 p-4 text-[15px] text-navy-950">
              Se este e-mail tiver cadastro, você vai receber um link para criar uma nova senha. Confira também a caixa de spam.
            </p>
          ) : status === 'done' ? (
            <p role="status" className="mt-4 rounded-2xl bg-tour/10 p-4 text-[15px] text-navy-950">
              Senha alterada. Abrindo o painel…
            </p>
          ) : (
            <form onSubmit={submit} noValidate className="mt-6 space-y-4">
              {recovering ? (
                <label className="block text-[14px] font-semibold text-navy-950">
                  Nova senha
                  <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
                </label>
              ) : (
                <label className="block text-[14px] font-semibold text-navy-950">
                  E-mail da conta
                  <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
                </label>
              )}
              {error && (
                <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={busy || auth.status === 'loading' || auth.status === 'disabled'}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-navy-950 text-[15px] font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                <KeyRound className="size-4" aria-hidden="true" />
                {recovering ? 'Salvar nova senha' : 'Enviar link'}
              </button>
            </form>
          )}
          <p className="mt-5 text-center text-[14px]">
            <Link to="/entrar" className="font-semibold text-navy-800 underline">
              Voltar para entrar
            </Link>
          </p>
        </div>
      </div>
    </main>
  )
}
