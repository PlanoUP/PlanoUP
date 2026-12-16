import { CalendarCheck, ChevronRight, MessageCircle, Plus, UserPlus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Compose } from '../app/Compose.tsx'
import { useNow, useStore } from '../app/store.tsx'
import { Empty, Loading } from '../components/ui.tsx'
import type { Lead } from '../data/types.ts'
import { relativeDay, STAGE_LABEL, todayQueue, upcoming, type Bucket } from '../lib/followup.ts'

const BUCKET_TITLE: Record<Bucket, string> = { atrasado: 'Atrasados', hoje: 'Para hoje', novo: 'Novos, ainda sem conversa' }

export function Today() {
  const { leads, base } = useStore()
  const now = useNow()
  const [compose, setCompose] = useState<{ lead: Lead; start: 'message' | 'result' } | null>(null)
  const queue = useMemo(() => (leads ? todayQueue(leads, now) : []), [leads, now])
  const next = useMemo(() => (leads ? upcoming(leads, now) : []), [leads, now])
  const raw = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const dateLabel = raw.charAt(0).toUpperCase() + raw.slice(1)

  if (!leads) return <Loading />

  const groups = (['atrasado', 'hoje', 'novo'] as Bucket[]).map((b) => ({ b, items: queue.filter((q) => q.bucket === b) })).filter((g) => g.items.length)
  const lateCount = queue.filter((q) => q.bucket === 'atrasado').length

  return (
    <div className="page page-today">
      <header className="today-head">
        <div className="today-top">
          <p className="today-date">{dateLabel}</p>
          <Link className="btn btn-small" to={`${base}/contatos/novo`}>
            <Plus size={17} aria-hidden="true" /> Novo contato
          </Link>
        </div>
        {queue.length ? (
          <h1>
            <span className="today-count">{queue.length}</span> {queue.length === 1 ? 'pessoa para chamar' : 'pessoas para chamar'}
          </h1>
        ) : (
          <h1>Ninguém para chamar hoje</h1>
        )}
        {lateCount > 0 && <p className="today-late">{lateCount === 1 ? '1 retorno atrasado' : `${lateCount} retornos atrasados`}. Comece por eles.</p>}
      </header>

      {leads.length === 0 ? (
        <Empty
          icon={<UserPlus size={28} />}
          title="Cadastre seu primeiro cliente"
          action={
            <div className="empty-actions">
              <Link className="btn" to={`${base}/contatos/novo`}>
                <Plus size={18} aria-hidden="true" /> Novo contato
              </Link>
              <Link className="btn btn-quiet" to={`${base}/mais#exemplos`}>
                Ver com exemplos
              </Link>
            </div>
          }
        >
          Anote nome, WhatsApp e de onde ele veio. A partir daí, o app lembra você de chamar no dia certo.
        </Empty>
      ) : queue.length === 0 ? (
        <Empty icon={<CalendarCheck size={28} />} title="Tudo em dia">
          {next.length ? `Seu próximo retorno é ${relativeDay(next[0].nextAt!, now)}, com ${next[0].name.split(' ')[0]}.` : 'Nenhum retorno marcado. Que tal reativar quem esfriou no Funil?'}
        </Empty>
      ) : (
        groups.map((g) => (
          <section key={g.b} className="today-group" aria-labelledby={`g-${g.b}`}>
            <h2 id={`g-${g.b}`} className={`group-title group-${g.b}`}>
              {BUCKET_TITLE[g.b]} <span>{g.items.length}</span>
            </h2>
            <ul className="call-list">
              {g.items.map(({ lead, bucket }) => (
                <CallCard key={lead.id} lead={lead} bucket={bucket} now={now} onWhats={() => setCompose({ lead, start: 'message' })} onDone={() => setCompose({ lead, start: 'result' })} />
              ))}
            </ul>
          </section>
        ))
      )}

      {next.length > 0 && (
        <section className="today-group" aria-labelledby="g-next">
          <h2 id="g-next" className="group-title">
            Próximos 7 dias <span>{next.length}</span>
          </h2>
          <ul className="mini-list">
            {next.map((l) => (
              <li key={l.id}>
                <Link to={`${base}/contatos/${l.id}`}>
                  <span className="mini-when">{relativeDay(l.nextAt!, now)}</span>
                  <span className="mini-name">{l.name}</span>
                  <span className="mini-stage">{STAGE_LABEL[l.stage]}</span>
                  <ChevronRight size={18} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {compose && <Compose lead={compose.lead} start={compose.start} onClose={() => setCompose(null)} />}
    </div>
  )
}

function CallCard({ lead, bucket, now, onWhats, onDone }: { lead: Lead; bucket: Bucket; now: Date; onWhats: () => void; onDone: () => void }) {
  const { base, interests, properties } = useStore()
  const propTitle = useMemo(() => {
    const ids = interests.filter((i) => i.leadId === lead.id).map((i) => i.propertyId)
    return properties?.find((p) => ids.includes(p.id))?.title ?? null
  }, [interests, properties, lead.id])
  const when =
    bucket === 'atrasado'
      ? `Era para ${relativeDay(lead.nextAt!, now)}`
      : bucket === 'hoje'
        ? `Hoje, ${new Date(lead.nextAt!).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
        : `Chegou ${relativeDay(lead.createdAt, now)}`
  return (
    <li className={`call call-${bucket}`}>
      <Link className="call-main" to={`${base}/contatos/${lead.id}`}>
        <span className="call-top">
          <span className="call-name">{lead.name}</span>
          {lead.temperature && <span className={`temp temp-${lead.temperature}`}>{lead.temperature === 'quente' ? 'Quente' : lead.temperature === 'morno' ? 'Morno' : 'Frio'}</span>}
        </span>
        <span className="call-meta">
          <span className={`call-when when-${bucket}`}>{when}</span>
          <span>{STAGE_LABEL[lead.stage]}</span>
          {propTitle && <span className="call-prop">{propTitle}</span>}
        </span>
      </Link>
      <div className="call-actions">
        <button type="button" className="btn btn-wa" onClick={onWhats}>
          <MessageCircle size={19} aria-hidden="true" /> WhatsApp
        </button>
        <button type="button" className="btn btn-quiet" onClick={onDone}>
          Já falei
        </button>
      </div>
    </li>
  )
}
