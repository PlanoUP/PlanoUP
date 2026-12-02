import { AlertTriangle, BadgeDollarSign, CalendarClock, Database, HardDrive, Loader2, Receipt, TrendingUp, Users } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { useAsyncData } from '@/hooks/useAsyncData'
import { PLANS, type PlanCode } from '@/lib/entitlements'
import { cn } from '@/utils/cn'
import { Field, inputClass } from './FormParts'
import {
  SUBSCRIPTION_LABELS,
  platformOverview,
  recordPayment,
  setSubscription,
  tenantBilling,
  type Payment,
  type PlatformTenant,
} from './platformApi'

const brl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const mb = (bytes: number) => `${(bytes / 1_048_576).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
const date = (iso: string | null | undefined) => (iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('pt-BR') : '—')
const planName = (code: string) => (PLANS[code as PlanCode]?.name ?? code)

/** Visão executiva: números do cadastro de assinaturas e pagamentos (não é contabilidade). */
export function BillingOverview({ version }: { version: number }) {
  const { data, loading } = useAsyncData(platformOverview, `billing-overview:${version}`)
  if (loading && !data) return <div className="h-40 animate-pulse rounded-3xl bg-white" aria-busy="true" />
  if (!data) return null
  const ticket = data.clients.active ? data.mrr / data.clients.active : null
  const cards = [
    { icon: TrendingUp, label: 'Receita recorrente (MRR)', value: brl(data.mrr), hint: `ARR ${brl(data.mrr * 12)}` },
    { icon: Users, label: 'Clientes ativos', value: String(data.clients.active), hint: `${data.clients.pending} aguardando ativação · ${data.clients.trialing} em implantação` },
    { icon: BadgeDollarSign, label: 'Ticket médio', value: ticket === null ? '—' : brl(ticket), hint: `Implantações recebidas: ${brl(data.payments.setupTotal)}` },
    {
      icon: AlertTriangle,
      label: 'Inadimplência',
      value: String(data.clients.overdue),
      hint: `${data.clients.suspended} suspensa(s) · ${data.clients.canceled} cancelada(s)`,
      alert: data.clients.overdue > 0,
    },
    { icon: Receipt, label: 'Recebido em 30 dias', value: brl(data.payments.received30d), hint: `Mensalidades: ${brl(data.payments.monthly30d)}` },
    { icon: CalendarClock, label: 'Contratos em 30 dias', value: `+${data.newContracts30d}`, hint: `${data.cancellations30d} cancelamento(s)` },
    { icon: Database, label: 'Banco de dados', value: mb(data.infra.databaseBytes), hint: 'Plano gratuito: 500 MB · Pro: 8 GB' },
    { icon: HardDrive, label: 'Arquivos (fotos)', value: mb(data.infra.storageBytes), hint: `${data.infra.storageObjects} arquivo(s) · gratuito: 1 GB · Pro: 100 GB` },
  ]
  return (
    <section aria-labelledby="visao-executiva" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="visao-executiva" className="font-display text-[20px] font-bold text-navy-950">
          Visão executiva
        </h2>
        <p className="text-[12.5px] text-slate">Valores do cadastro de assinaturas; não substituem a contabilidade.</p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className={cn('rounded-3xl bg-white p-5 shadow-card', c.alert && 'ring-2 ring-red-200')}>
            <dt className="flex items-center gap-2 text-[13px] font-semibold text-slate">
              <c.icon className="size-4" aria-hidden="true" />
              {c.label}
            </dt>
            <dd className="mt-2 font-display text-[24px] leading-none font-bold text-navy-950 tabular-nums">{c.value}</dd>
            <dd className="mt-1.5 text-[12.5px] text-slate">{c.hint}</dd>
          </div>
        ))}
      </dl>
      {Object.keys(data.byPlan).length > 0 && (
        <p className="text-[13.5px] text-slate">
          Ativos por plano:{' '}
          {Object.entries(data.byPlan)
            .map(([code, n]) => `${planName(code)} (${n})`)
            .join(' · ')}
        </p>
      )}
    </section>
  )
}

const KIND_LABELS: Record<Payment['kind'], string> = { setup: 'Implantação', monthly: 'Mensalidade', addon: 'Adicional', refund: 'Estorno' }
const METHODS: Record<string, string> = { pix: 'Pix', card: 'Cartão', boleto: 'Boleto', transfer: 'Transferência', cash: 'Dinheiro', other: 'Outro' }
const LOG_LABELS: Record<string, string> = {
  account_created: 'Conta criada pelo cliente',
  subscription_updated: 'Assinatura alterada',
  payment_recorded: 'Pagamento registrado',
}

/** Assinatura e pagamentos de um cliente: ativação manual, registro de pagamento, cancelamento e histórico. */
export function SubscriptionPanel({ tenant, onChanged }: { tenant: PlatformTenant; onChanged: () => void }) {
  const [version, setVersion] = useState(0)
  const { data, loading, error } = useAsyncData(() => tenantBilling(tenant.id), `billing:${tenant.id}:${version}`)
  const [busy, setBusy] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [today] = useState(() => new Date().toISOString().slice(0, 10))
  const [pay, setPay] = useState({ kind: 'monthly' as Payment['kind'], amount: '', paidAt: today, method: 'pix', notes: '' })
  const [cancelReason, setCancelReason] = useState('')
  const sub = data?.subscription

  async function run(label: string, task: () => Promise<unknown>, ok: string) {
    setBusy(label)
    setFeedback(null)
    try {
      await task()
      setFeedback({ tone: 'ok', text: ok })
      setVersion((v) => v + 1)
      onChanged()
    } catch (err) {
      setFeedback({ tone: 'error', text: err instanceof Error ? err.message : 'Não foi possível concluir.' })
    } finally {
      setBusy(null)
    }
  }

  function submitPayment(e: FormEvent) {
    e.preventDefault()
    const amount = Number(pay.amount.replace(/\./g, '').replace(',', '.'))
    if (!(amount > 0)) return setFeedback({ tone: 'error', text: 'Informe o valor recebido.' })
    void run('pay', () => recordPayment(tenant.id, { ...pay, amount }), pay.kind === 'monthly' ? 'Mensalidade registrada: período estendido em 1 mês.' : 'Pagamento registrado.')
  }

  if (error) return <p role="alert" className="mt-3 text-[13.5px] text-red-700">{error.message}</p>
  if (loading && !data) return <div className="mt-3 h-24 animate-pulse rounded-2xl bg-sand" aria-busy="true" />
  if (!data) return null

  const monthlyDefault = sub?.monthly_amount ?? PLANS[tenant.plan as PlanCode]?.price?.monthly ?? null
  const setupDefault = sub?.setup_amount ?? PLANS[tenant.plan as PlanCode]?.price?.setup ?? null

  return (
    <div className="mt-4 space-y-4 rounded-2xl bg-sand p-4">
      <dl className="grid gap-3 text-[13.5px] sm:grid-cols-4">
        <div>
          <dt className="text-slate">Assinatura</dt>
          <dd className="font-semibold text-navy-950">{sub ? SUBSCRIPTION_LABELS[sub.status] : 'Sem assinatura'}</dd>
        </div>
        <div>
          <dt className="text-slate">Mensalidade</dt>
          <dd className="font-semibold text-navy-950">{monthlyDefault !== null ? brl(Number(monthlyDefault)) : '—'}</dd>
        </div>
        <div>
          <dt className="text-slate">Implantação</dt>
          <dd className="font-semibold text-navy-950">{setupDefault !== null ? brl(Number(setupDefault)) : '—'}</dd>
        </div>
        <div>
          <dt className="text-slate">Pago até</dt>
          <dd className={cn('font-semibold', tenant.subscription?.overdue ? 'text-red-700' : 'text-navy-950')}>
            {date(sub?.current_period_end)}
            {tenant.subscription?.overdue ? ' · em atraso' : ''}
          </dd>
        </div>
      </dl>
      {data.onboarding && (
        <p className="text-[13px] text-slate">
          Cadastro: {data.onboarding.segment}
          {data.onboarding.company ? ` · ${data.onboarding.company}` : ''}
          {data.onboarding.goal ? ` · objetivo: ${data.onboarding.goal.replace(/_/g, ' ')}` : ''}
          {data.onboarding.requested_plan ? ` · plano pedido: ${planName(data.onboarding.requested_plan)}` : ''}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {sub?.status !== 'active' && (
          <Button
            type="button"
            size="sm"
            disabled={busy !== null}
            onClick={() =>
              void run(
                'activate',
                () => setSubscription(tenant.id, { status: 'active', activateTenant: true, monthly: monthlyDefault, setup: setupDefault }),
                'Assinatura ativa e conta liberada. Registre o pagamento para marcar o período pago.',
              )
            }
          >
            {busy === 'activate' && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Ativar assinatura e conta
          </Button>
        )}
        {sub?.status === 'active' && (
          <Button type="button" size="sm" variant="outline" disabled={busy !== null} onClick={() => void run('late', () => setSubscription(tenant.id, { status: 'past_due' }), 'Marcada como em atraso.')}>
            Marcar em atraso
          </Button>
        )}
      </div>

      <form onSubmit={submitPayment} className="grid gap-3 sm:grid-cols-[140px_130px_150px_130px_auto] sm:items-end">
        <Field label="Pagamento">
          <select value={pay.kind} onChange={(e) => setPay({ ...pay, kind: e.target.value as Payment['kind'] })} className={inputClass}>
            {(Object.keys(KIND_LABELS) as Payment['kind'][]).map((k) => (
              <option key={k} value={k}>
                {KIND_LABELS[k]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Valor (R$)">
          <input value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} inputMode="decimal" placeholder={monthlyDefault ? String(monthlyDefault).replace('.', ',') : ''} className={inputClass} />
        </Field>
        <Field label="Data">
          <input type="date" value={pay.paidAt} max={today} onChange={(e) => setPay({ ...pay, paidAt: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Forma">
          <select value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })} className={inputClass}>
            {Object.entries(METHODS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </Field>
        <Button type="submit" size="md" disabled={busy !== null} className="h-12">
          Registrar
        </Button>
      </form>

      {data.payments.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-[13px]">
            <caption className="sr-only">Pagamentos registrados</caption>
            <thead className="text-slate">
              <tr>
                <th className="py-1.5 font-semibold">Data</th>
                <th className="py-1.5 font-semibold">Tipo</th>
                <th className="py-1.5 font-semibold">Forma</th>
                <th className="py-1.5 text-right font-semibold">Valor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-navy-950/8">
              {data.payments.slice(0, 12).map((p) => (
                <tr key={p.id}>
                  <td className="py-1.5">{date(p.paid_at)}</td>
                  <td className="py-1.5">{KIND_LABELS[p.kind]}</td>
                  <td className="py-1.5">{p.method ? METHODS[p.method] ?? p.method : '—'}</td>
                  <td className={cn('py-1.5 text-right font-semibold tabular-nums', p.amount < 0 ? 'text-red-700' : 'text-navy-950')}>{brl(Number(p.amount))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {sub && sub.status !== 'canceled' && (
        <details className="text-[13.5px]">
          <summary className="cursor-pointer font-semibold text-red-700">Cancelar assinatura</summary>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
            <Field label="Motivo" className="flex-1">
              <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} maxLength={300} className={inputClass} />
            </Field>
            <Button
              type="button"
              variant="ghost"
              className="h-12 text-red-700 hover:bg-red-50"
              disabled={busy !== null}
              onClick={() => void run('cancel', () => setSubscription(tenant.id, { status: 'canceled', cancelReason: cancelReason || null }), 'Assinatura cancelada. Os dados do cliente continuam guardados.')}
            >
              Confirmar cancelamento
            </Button>
          </div>
          <p className="mt-1 text-slate">Cancelar não apaga dados nem tira o site do ar; para isso use "Suspender".</p>
        </details>
      )}

      {data.log.length > 0 && (
        <details className="text-[13px]">
          <summary className="cursor-pointer font-semibold text-navy-800">Histórico administrativo</summary>
          <ul className="mt-2 space-y-1 text-slate">
            {data.log.slice(0, 20).map((l, i) => (
              <li key={i}>
                {new Date(l.at).toLocaleString('pt-BR')} · {LOG_LABELS[l.action] ?? l.action}
                {l.detail?.status ? ` → ${String(l.detail.status)}` : ''}
                {l.detail?.amount ? ` (${brl(Number(l.detail.amount))})` : ''}
              </li>
            ))}
          </ul>
        </details>
      )}

      {feedback && (
        <p role={feedback.tone === 'error' ? 'alert' : 'status'} className={cn('rounded-xl px-4 py-2.5 text-[13.5px] font-medium', feedback.tone === 'error' ? 'bg-red-50 text-red-800' : 'bg-tour/10 text-tour')}>
          {feedback.text}
        </p>
      )}
    </div>
  )
}
