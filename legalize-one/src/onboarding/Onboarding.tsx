import { Check, Sparkles } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useAuth } from '@/auth/context'
import { Button } from '@/components/ui/Button'
import { Field, inputClass } from '@/dashboard/FormParts'
import { useWorkspaceState } from '@/dashboard/workspace'
import { useAsyncData } from '@/hooks/useAsyncData'
import { cn } from '@/utils/cn'
import { GOAL_LABELS, PLAN_KEY, SEGMENT_LABELS, createAccount, listSellablePlans, type AccountInput, type Goal, type Segment } from './accountApi'

const ACCENTS: { value: string; label: string; swatch: string }[] = [
  { value: 'navy', label: 'Azul profundo', swatch: 'bg-[#0b1f4d]' },
  { value: 'blue', label: 'Azul celeste', swatch: 'bg-[#2563eb]' },
  { value: 'emerald', label: 'Verde', swatch: 'bg-[#047857]' },
  { value: 'wine', label: 'Vinho', swatch: 'bg-[#7f1d1d]' },
  { value: 'graphite', label: 'Grafite', swatch: 'bg-[#334155]' },
  { value: 'gold', label: 'Dourado', swatch: 'bg-[#b08d57]' },
]

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: v % 1 ? 2 : 0 })

function storedPlan(): string {
  try {
    return localStorage.getItem(PLAN_KEY) ?? ''
  } catch {
    return ''
  }
}

/**
 * Primeiro acesso de quem criou o próprio acesso: dados mínimos para montar a conta.
 * A conta nasce "aguardando ativação" (sem cobrança automática); o admin ativa depois do pagamento.
 */
export function Onboarding() {
  const auth = useAuth()
  const { refresh } = useWorkspaceState()
  const { data: plans, loading } = useAsyncData(() => listSellablePlans(), 'sellable-plans')
  const [form, setForm] = useState<AccountInput>(() => ({
    name: auth.fullName ?? '',
    company: '',
    segment: 'corretor',
    whatsapp: '',
    accent: 'navy',
    goal: '',
    plan: storedPlan(),
    creci: '',
  }))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const plan = form.plan || plans?.[0]?.code || ''

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (form.name.trim().length < 2) return setError('Informe seu nome profissional.')
    const digits = form.whatsapp.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 13) return setError('Informe seu WhatsApp com DDD.')
    if (!plan) return setError('Escolha um plano.')
    setBusy(true)
    setError('')
    try {
      await createAccount({ ...form, plan, whatsapp: digits })
      try {
        localStorage.removeItem(PLAN_KEY)
      } catch {
        /* opcional */
      }
      await auth.refresh()
      refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar a conta.')
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-3xl bg-white p-6 shadow-card sm:p-8">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-100 px-3 py-1 text-[12.5px] font-semibold text-navy-800">
          <Sparkles className="size-3.5" aria-hidden="true" />
          Primeiro acesso
        </span>
        <h1 className="mt-3 font-display text-[26px] font-bold tracking-[-0.02em] text-navy-950">Vamos configurar sua conta</h1>
        <p className="mt-1 text-[15px] text-slate">Só o necessário. Você muda tudo depois, no painel.</p>

        <form onSubmit={submit} noValidate className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Nome profissional">
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={120} autoComplete="name" className={inputClass} />
          </Field>
          <Field label="Empresa (opcional)">
            <input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} maxLength={120} autoComplete="organization" className={inputClass} />
          </Field>
          <Field label="Segmento">
            <select value={form.segment} onChange={(e) => setForm({ ...form, segment: e.target.value as Segment })} className={inputClass}>
              {(Object.keys(SEGMENT_LABELS) as Segment[]).map((k) => (
                <option key={k} value={k}>
                  {SEGMENT_LABELS[k]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="WhatsApp">
            <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="(84) 99999-9999" className={inputClass} />
          </Field>
          {form.segment !== 'outro' && (
            <Field label="CRECI (opcional)">
              <input value={form.creci} onChange={(e) => setForm({ ...form, creci: e.target.value })} maxLength={40} className={inputClass} />
            </Field>
          )}
          <Field label="Objetivo principal">
            <select value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value as Goal | '' })} className={inputClass}>
              <option value="">Selecione</option>
              {(Object.keys(GOAL_LABELS) as Goal[]).map((k) => (
                <option key={k} value={k}>
                  {GOAL_LABELS[k]}
                </option>
              ))}
            </select>
          </Field>

          <fieldset className="sm:col-span-2">
            <legend className="text-[14px] font-semibold text-navy-950">Cor da sua identidade visual</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {ACCENTS.map((a) => (
                <label key={a.value} className={cn('flex cursor-pointer items-center gap-2 rounded-full border px-3 py-2 text-[13px] font-semibold', form.accent === a.value ? 'border-navy-800 bg-sand' : 'border-navy-950/15')}>
                  <input type="radio" name="accent" value={a.value} checked={form.accent === a.value} onChange={() => setForm({ ...form, accent: a.value })} className="sr-only" />
                  <span className={cn('size-4 rounded-full', a.swatch)} aria-hidden="true" />
                  {a.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="sm:col-span-2">
            <legend className="text-[14px] font-semibold text-navy-950">Plano</legend>
            {loading && !plans ? (
              <div className="mt-2 h-20 animate-pulse rounded-2xl bg-sand" aria-busy="true" />
            ) : plans && plans.length ? (
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {plans.map((p) => (
                  <label
                    key={p.code}
                    className={cn('flex cursor-pointer items-start gap-3 rounded-2xl border p-4', plan === p.code ? 'border-navy-800 bg-sand ring-2 ring-navy-800/15' : 'border-navy-950/15')}
                  >
                    <input type="radio" name="plan" value={p.code} checked={plan === p.code} onChange={() => setForm({ ...form, plan: p.code })} className="mt-1 accent-navy-800" />
                    <span>
                      <span className="block text-[14.5px] font-bold text-navy-950">{p.public_name ?? p.name}</span>
                      <span className="block text-[13px] text-slate">
                        {p.monthly_fee !== null ? `${brl(p.monthly_fee)}/mês` : 'Valor na proposta'}
                        {p.setup_fee ? ` + ${brl(p.setup_fee)} de implantação` : ''}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-[14px] text-slate">Não foi possível carregar os planos agora.</p>
            )}
          </fieldset>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-2.5 text-[14px] text-red-800 sm:col-span-2">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-3 sm:col-span-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-[13px] text-slate">
              <Check className="mt-0.5 size-4 shrink-0 text-tour" aria-hidden="true" />
              Nada é cobrado agora. A Impulsigo confirma o plano com você e ativa a conta.
            </p>
            <Button type="submit" disabled={busy || !plans?.length}>
              {busy ? 'Criando…' : 'Criar minha conta'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
