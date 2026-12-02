import { useState } from 'react'
import { Link } from 'react-router'
import { cn } from '@/utils/cn'
import { LEAD_CHANNEL_LABELS, LEAD_STATUS_HINTS, LEAD_STATUS_LABELS, formatWhen, type Lead, type LeadStatus } from './leadsApi'
import { LEAD_STATUS_DOTS } from './leadStatusTones'
export interface BoardProps {
  stages: LeadStatus[]
  leads: Lead[]
  propertyOf: (l: Lead) => { title: string; code: string | null } | undefined
  onMove: (lead: Lead, status: LeadStatus) => void
  /** Endereço do cartão; `null` deixa o cartão sem link (vitrines e demonstrações). */
  linkTo?: ((lead: Lead) => string) | null
  /** Dados de CRM do cartão (dias na etapa, valor e etiquetas), quando o banco tem a migration 0018. */
  extras?: (lead: Lead) => { days: number | null; value: number | null; tags: string[] } | undefined
}

function money(v: number): string {
  if (v >= 1_000_000) return `R$ ${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (v >= 10_000) return `R$ ${Math.round(v / 1000).toLocaleString('pt-BR')} mil`
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/**
 * Funil (Kanban): uma coluna por etapa. No computador, arraste o cartão; no celular (e por teclado),
 * use "Mover para" no próprio cartão.
 */
export function LeadBoard({ stages, leads, propertyOf, onMove, linkTo = (l) => `/dashboard/contatos/${l.id}`, extras }: BoardProps) {
  const [dragging, setDragging] = useState<string | null>(null)
  const [over, setOver] = useState<LeadStatus | null>(null)
  const byId = new Map(leads.map((l) => [l.id, l]))

  return (
    <div className="-mx-4 mt-6 flex snap-x gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:px-0">
      {stages.map((s) => {
        const col = leads.filter((l) => l.status === s)
        return (
          <section
            key={s}
            aria-label={LEAD_STATUS_LABELS[s]}
            onDragOver={(e) => {
              if (!dragging) return
              e.preventDefault()
              setOver(s)
            }}
            onDragLeave={() => setOver((o) => (o === s ? null : o))}
            onDrop={(e) => {
              e.preventDefault()
              const lead = dragging ? byId.get(dragging) : undefined
              setDragging(null)
              setOver(null)
              if (lead) onMove(lead, s)
            }}
            className={cn(
              'w-[82%] max-w-[300px] shrink-0 snap-start rounded-3xl bg-navy-950/4 p-3 transition-colors sm:w-[264px]',
              over === s && 'bg-navy-950/10 ring-2 ring-navy-800/30',
            )}
          >
            <header className="flex items-center justify-between px-1 pb-1">
              <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-navy-950">
                <span className={cn('size-2 rounded-full', LEAD_STATUS_DOTS[s])} aria-hidden="true" />
                {LEAD_STATUS_LABELS[s]}
              </span>
              <span className="rounded-full bg-white px-2 text-[12px] font-semibold text-slate tabular-nums">{col.length}</span>
            </header>
            <p className="px-1 pb-2 text-[12px] text-slate">{LEAD_STATUS_HINTS[s]}</p>
            <ul className="space-y-2">
              {col.map((l) => {
                const p = propertyOf(l)
                const x = extras?.(l)
                return (
                  <li
                    key={l.id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', l.id)
                      setDragging(l.id)
                    }}
                    onDragEnd={() => {
                      setDragging(null)
                      setOver(null)
                    }}
                    className={cn(
                      'rounded-2xl bg-white p-3 shadow-card transition-shadow hover:shadow-float sm:cursor-grab',
                      l.status === 'new' && 'ring-2 ring-gold-500/60',
                      dragging === l.id && 'opacity-50',
                    )}
                  >
                    {(() => {
                      const body = (
                        <>
                          <span className="flex items-start justify-between gap-2">
                            <span className="truncate text-[14.5px] font-semibold text-navy-950">{l.name || 'Sem nome'}</span>
                            <span className="shrink-0 text-[11.5px] text-slate">{formatWhen(l.created_at)}</span>
                          </span>
                          <span className="mt-0.5 block truncate text-[12.5px] text-slate">
                            {p ? `${p.code ? `${p.code} · ` : ''}${p.title}` : LEAD_CHANNEL_LABELS[l.channel]}
                          </span>
                          {x && (x.value || x.days !== null || x.tags.length > 0) && (
                            <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px]">
                              {x.value ? <span className="font-bold text-navy-950">{money(x.value)}</span> : null}
                              {x.days !== null && (
                                <span className={cn('font-medium', x.days >= 7 ? 'text-red-700' : 'text-slate')}>
                                  {x.days === 0 ? 'hoje nesta etapa' : `${x.days}d nesta etapa`}
                                </span>
                              )}
                              {x.tags.slice(0, 2).map((t) => (
                                <span key={t} className="rounded-full bg-sand px-2 py-0.5 font-semibold text-navy-800">
                                  {t}
                                </span>
                              ))}
                            </span>
                          )}
                        </>
                      )
                      return linkTo ? (
                        <Link to={linkTo(l)} className="block rounded-lg outline-offset-2">
                          {body}
                        </Link>
                      ) : (
                        <span className="block">{body}</span>
                      )
                    })()}
                    <label className="mt-2 flex items-center gap-2 text-[12px] text-slate">
                      <span className="shrink-0">Etapa</span>
                      <select
                        value={l.status}
                        onChange={(e) => onMove(l, e.target.value as LeadStatus)}
                        aria-label={`Mover ${l.name || 'contato'} para outra etapa`}
                        className="h-11 min-w-0 flex-1 rounded-full border border-navy-950/12 bg-white px-3 text-[16px] sm:h-9 sm:text-[13px] font-medium text-navy-950 outline-none focus:border-navy-800"
                      >
                        {stages.map((o) => (
                          <option key={o} value={o}>
                            {LEAD_STATUS_LABELS[o]}
                          </option>
                        ))}
                      </select>
                    </label>
                  </li>
                )
              })}
              {col.length === 0 && (
                <li className="rounded-2xl border border-dashed border-navy-950/15 p-4 text-center text-[12.5px] text-slate">Vazio</li>
              )}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
