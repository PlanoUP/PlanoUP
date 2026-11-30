import { track } from '@/lib/analytics'

export const PLAN_EVENT = 'impulsigo:plan'

/** Escolher um plano só preenche o formulário de contratação — não há cobrança nesta página. */
export function choosePlan(plan: string) {
  track('plan_selected', { plan })
  window.dispatchEvent(new CustomEvent<string>(PLAN_EVENT, { detail: plan }))
  document.getElementById('contratar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
