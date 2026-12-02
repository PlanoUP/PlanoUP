import { CheckCircle2, Circle, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { useFeatures } from '@/dashboard/useFeatures'
import { useWorkspace } from '@/dashboard/workspace'
import { useAsyncData } from '@/hooks/useAsyncData'
import { requireSupabase } from '@/lib/supabase'

interface Step {
  id: string
  label: string
  to: string
  done: boolean
}

const dismissKey = (tenantId: string) => `impulsigo:primeiros-passos:${tenantId}`

/** Primeiros passos da conta, calculados dos dados reais (some quando tudo estiver feito ou ao dispensar). */
export function FirstSteps() {
  const ws = useWorkspace()
  const features = useFeatures(ws.tenantId)
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(dismissKey(ws.tenantId)) === '1'
    } catch {
      return false
    }
  })
  const { data } = useAsyncData(async () => {
    const supabase = await requireSupabase()
    const count = async (table: string) => {
      const { count: n } = await supabase.from(table).select('id', { head: true, count: 'exact' }).eq('tenant_id', ws.tenantId)
      return n ?? 0
    }
    const [leads, properties, tasks, broker, settings] = await Promise.all([
      count('leads'),
      count('properties'),
      features.crm && features.crmSchema ? count('crm_tasks') : Promise.resolve(0),
      ws.brokerId
        ? supabase.from('brokers').select('photo_url, bio, public_profile, whatsapp').eq('id', ws.brokerId).maybeSingle().then((r) => r.data)
        : Promise.resolve(null),
      supabase.from('tenant_settings').select('whatsapp, logo_url').eq('tenant_id', ws.tenantId).maybeSingle().then((r) => r.data),
    ])
    return { leads, properties, tasks, broker, settings }
  }, `first-steps:${ws.tenantId}:${features.crm}:${features.site}:${features.crmSchema}`)

  if (hidden || !data || ws.role === 'broker') return null
  const b = data.broker as { photo_url?: string | null; bio?: string | null; public_profile?: boolean; whatsapp?: string | null } | null
  const st = data.settings as { whatsapp?: string | null; logo_url?: string | null } | null
  const steps: Step[] = [
    { id: 'perfil', label: 'Complete seu perfil (foto e apresentação)', to: ws.kind === 'solo' ? '/dashboard/meu-site' : '/dashboard/imobiliaria', done: Boolean(b?.photo_url && b?.bio) || Boolean(st?.logo_url) },
    { id: 'whatsapp', label: 'Confira seu WhatsApp de atendimento', to: ws.kind === 'solo' ? '/dashboard/meu-site' : '/dashboard/imobiliaria', done: Boolean(b?.whatsapp || st?.whatsapp) },
    { id: 'contatos', label: 'Cadastre ou importe seus primeiros contatos', to: '/dashboard/contatos/importar', done: data.leads > 0 },
    ...(features.crm ? [{ id: 'agenda', label: 'Agende um retorno ou visita', to: '/dashboard/contatos', done: data.tasks > 0 }] : []),
    { id: 'imovel', label: 'Cadastre um imóvel', to: '/dashboard/imoveis/novo', done: data.properties > 0 },
    ...(features.site && ws.kind === 'solo' ? [{ id: 'site', label: 'Publique sua página', to: '/dashboard/meu-site', done: Boolean(b?.public_profile) }] : []),
  ]
  // Sem a tela "Meu site" (CRM sem site), o perfil fica nos dados da conta.
  if (!features.site) for (const s of steps) if (s.to === '/dashboard/meu-site') s.to = '/dashboard/conta'
  const done = steps.filter((s) => s.done).length
  if (done === steps.length) return null

  function dismiss() {
    try {
      localStorage.setItem(dismissKey(ws.tenantId), '1')
    } catch {
      /* opcional */
    }
    setHidden(true)
  }

  return (
    <section aria-labelledby="primeiros-passos" className="rounded-3xl bg-white p-5 shadow-card sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="primeiros-passos" className="font-display text-[19px] font-bold text-navy-950">
            Primeiros passos
          </h2>
          <p className="mt-1 text-[14px] text-slate">
            {done} de {steps.length} concluídos
          </p>
        </div>
        <button type="button" onClick={dismiss} aria-label="Dispensar primeiros passos" className="flex size-10 items-center justify-center rounded-full text-slate hover:bg-sand">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-navy-950/6" aria-hidden="true">
        <div className="h-full rounded-full bg-navy-700" style={{ width: `${(done / steps.length) * 100}%` }} />
      </div>
      <ul className="mt-4 space-y-1">
        {steps.map((s) => (
          <li key={s.id}>
            <Link to={s.to} className="flex min-h-11 items-center gap-3 rounded-xl px-2 text-[14.5px] hover:bg-sand">
              {s.done ? <CheckCircle2 className="size-5 shrink-0 text-tour" aria-hidden="true" /> : <Circle className="size-5 shrink-0 text-slate" aria-hidden="true" />}
              <span className={s.done ? 'text-slate line-through' : 'font-semibold text-navy-950'}>{s.label}</span>
              <span className="sr-only">{s.done ? '(concluído)' : '(pendente)'}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
