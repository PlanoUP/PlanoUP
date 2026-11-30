import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'
import { nameLines } from './nameLines'

/**
 * Topo da página do corretor — o MESMO componente na página real (`/corretor/:slug`), no
 * personalizador "Veja como seria o seu site" e nas telas de apresentação da Impulsigo.
 *
 * Responde ao espaço disponível (container queries), não à largura da janela: assim a prévia
 * de celular dentro de um computador mostra o layout de celular de verdade.
 *
 * Estilos (templates):
 * - signature: editorial e sofisticado — nome grande em duas linhas, foto em arco (o padrão atual).
 * - modern: tecnológico — luz em diagonal, foto em retângulo alto, dados em cápsulas de vidro.
 * - essential: claro e direto — fundo branco, foco no botão de contato.
 * As cores vêm das variáveis do tema (`--color-navy-*` = principal, `--color-gold-*` = destaque).
 */
export type BrokerTemplate = 'signature' | 'modern' | 'essential'

export interface BrokerHeroFact {
  icon: LucideIcon
  text: string
}

export interface BrokerHeroViewProps {
  name: string
  title: string
  tagline: string
  headline?: string | null
  facts: BrokerHeroFact[]
  photoUrl?: string | null
  coverUrl?: string | null
  logoUrl?: string | null
  creci?: string | null
  template?: BrokerTemplate
  /** Botões (WhatsApp, compartilhar). */
  actions: ReactNode
  /** Faixa inferior (telefone, Instagram, e-mail). */
  contactBar?: ReactNode
  headingId?: string
  /** Na prévia não há prioridade de rede para a foto (evita competir com a página). */
  priority?: boolean
}


const pad = 'mx-auto w-full max-w-[1280px] px-4 @min-[40rem]:px-6 @min-[64rem]:px-10'

function Initials({ name, className }: { name: string; className?: string }) {
  const [first, last] = nameLines(name)
  return (
    <span className={cn('flex size-full items-center justify-center font-display font-extrabold', className)}>
      {first.charAt(0)}
      {last.charAt(0)}
    </span>
  )
}

export function BrokerHeroView(props: BrokerHeroViewProps) {
  const template = props.template ?? 'signature'
  return (
    <div className="@container">
      {template === 'modern' ? <Modern {...props} /> : template === 'essential' ? <Essential {...props} /> : <Signature {...props} />}
    </div>
  )
}

function Facts({ facts, className, iconClass }: { facts: BrokerHeroFact[]; className?: string; iconClass?: string }) {
  if (!facts.length) return null
  return (
    <ul className={cn('flex flex-wrap gap-x-5 gap-y-2 text-[14px]', className)}>
      {facts.map((f) => (
        <li key={f.text} className="inline-flex items-center gap-1.5">
          <f.icon className={cn('size-4', iconClass)} aria-hidden="true" />
          {f.text}
        </li>
      ))}
    </ul>
  )
}

function Signature({ name, title, tagline, headline, facts, photoUrl, coverUrl, creci, actions, contactBar, headingId, priority = true }: BrokerHeroViewProps) {
  const [first, last] = nameLines(name)
  return (
    <section aria-labelledby={headingId} className="relative overflow-hidden bg-navy-950 text-white">
      {coverUrl && (
        <img
          src={coverUrl}
          alt=""
          aria-hidden="true"
          fetchPriority={priority ? 'high' : 'auto'}
          className="absolute inset-0 size-full object-cover opacity-30 mix-blend-luminosity"
        />
      )}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(70%_80%_at_85%_30%,color-mix(in_oklab,var(--color-gold-500)_38%,transparent),transparent_70%)]"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/80 to-navy-950/20" />

      <div className={cn('relative grid items-end gap-8 pt-10 @min-[64rem]:grid-cols-[1.15fr_0.85fr] @min-[64rem]:pt-16', pad)}>
        {/* Foto: moldura em arco, encostada na base do topo (no celular, vem primeiro) */}
        <div className="relative mx-auto w-[260px] @min-[40rem]:w-[320px] @min-[64rem]:order-2 @min-[64rem]:mr-0 @min-[64rem]:w-full @min-[64rem]:max-w-[440px]">
          <div className="aspect-[4/5] overflow-hidden rounded-t-[999px] bg-gradient-to-b from-gold-400/70 to-gold-600/40 ring-1 ring-white/15">
            {photoUrl ? (
              <img src={photoUrl} alt={`Foto de ${name}`} fetchPriority={priority ? 'high' : 'auto'} className="size-full object-cover object-top" />
            ) : (
              <Initials name={name} className="text-[96px] text-white/90" />
            )}
          </div>
          {creci && (
            <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white px-4 py-2 text-[12.5px] font-bold whitespace-nowrap text-navy-950 shadow-[var(--shadow-float)] @min-[64rem]:left-0 @min-[64rem]:-translate-x-6">
              {creci}
            </span>
          )}
        </div>

        <div className="pb-10 @min-[64rem]:order-1 @min-[64rem]:pb-16">
          <h1 id={headingId} className="font-display text-[54px] leading-[0.92] font-extrabold tracking-[-0.045em] @min-[40rem]:text-[76px] @min-[64rem]:text-[88px]">
            <span className="block">{first}</span>
            {last && <span className="block text-gold-400">{last}</span>}
          </h1>
          <p className="mt-6 inline-flex rounded-xl border border-white/45 px-5 py-2.5 text-[13px] font-semibold tracking-[0.2em] uppercase">{title}</p>
          <p className="mt-6 max-w-md font-display text-[22px] leading-snug font-semibold @min-[40rem]:text-[26px]">{tagline}</p>
          {headline && <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-white/75">{headline}</p>}
          <Facts facts={facts} className="mt-5 text-white/75" iconClass="text-gold-400" />
          <div className="mt-8 flex flex-col gap-3 @min-[40rem]:flex-row">{actions}</div>
        </div>
      </div>

      {contactBar && (
        <div className="relative border-t border-white/10 bg-black/35">
          <div className={cn('flex flex-wrap items-center gap-x-7 gap-y-3 py-4 text-[15px]', pad)}>{contactBar}</div>
        </div>
      )}
    </section>
  )
}

function Modern({ name, title, tagline, headline, facts, photoUrl, creci, actions, contactBar, headingId, priority = true }: BrokerHeroViewProps) {
  return (
    <section aria-labelledby={headingId} className="relative overflow-hidden bg-navy-950 text-white">
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,color-mix(in_oklab,var(--color-gold-500)_30%,transparent)_50%,transparent_65%)]" />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.12] [background-image:linear-gradient(rgb(255_255_255/.5)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/.5)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(70%_70%_at_70%_40%,black,transparent)]"
      />
      <div className={cn('relative grid items-center gap-8 py-10 @min-[64rem]:grid-cols-[1.2fr_0.8fr] @min-[64rem]:py-20', pad)}>
        <div className="@min-[64rem]:order-1">
          <p className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-3.5 py-1.5 text-[12px] font-bold tracking-[0.14em] text-navy-950 uppercase">
            <span className="size-1.5 rounded-full bg-navy-950" />
            {title}
          </p>
          <h1 id={headingId} className="mt-5 font-display text-[44px] leading-[0.98] font-bold tracking-[-0.04em] @min-[40rem]:text-[64px] @min-[64rem]:text-[76px]">
            {name}
          </h1>
          <p className="mt-5 max-w-lg text-[19px] leading-snug text-white/85 @min-[40rem]:text-[22px]">{tagline}</p>
          {headline && <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-white/60">{headline}</p>}
          {facts.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2">
              {facts.map((f) => (
                <li key={f.text} className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-1.5 text-[13px] backdrop-blur">
                  <f.icon className="size-3.5 text-gold-400" aria-hidden="true" />
                  {f.text}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8 flex flex-col gap-3 @min-[40rem]:flex-row">{actions}</div>
        </div>
        <div className="relative mx-auto w-[240px] @min-[40rem]:w-[300px] @min-[64rem]:order-2 @min-[64rem]:w-full @min-[64rem]:max-w-[380px]">
          <div aria-hidden="true" className="absolute -inset-3 rounded-[34px] border border-gold-400/40" />
          <div className="relative aspect-[3/4] overflow-hidden rounded-[28px] bg-gradient-to-br from-navy-800 to-navy-950 ring-1 ring-white/15">
            {photoUrl ? (
              <img src={photoUrl} alt={`Foto de ${name}`} fetchPriority={priority ? 'high' : 'auto'} className="size-full object-cover object-top" />
            ) : (
              <Initials name={name} className="text-[84px] text-white/90" />
            )}
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-navy-950/80 to-transparent" />
            {creci && <span className="absolute bottom-4 left-4 text-[12.5px] font-semibold tracking-wide text-white/90">{creci}</span>}
          </div>
        </div>
      </div>
      {contactBar && (
        <div className="relative border-t border-white/10">
          <div className={cn('flex flex-wrap items-center gap-x-7 gap-y-3 py-4 text-[15px]', pad)}>{contactBar}</div>
        </div>
      )}
    </section>
  )
}

function Essential({ name, title, tagline, headline, facts, photoUrl, logoUrl, creci, actions, contactBar, headingId, priority = true }: BrokerHeroViewProps) {
  return (
    <section aria-labelledby={headingId} className="relative overflow-hidden bg-white text-navy-950">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-gold-500" />
      <div className={cn('relative grid items-center gap-8 py-10 @min-[64rem]:grid-cols-[auto_1fr] @min-[64rem]:gap-14 @min-[64rem]:py-16', pad)}>
        <div className="relative mx-auto size-[180px] @min-[40rem]:size-[220px] @min-[64rem]:size-[260px]">
          <div className="size-full overflow-hidden rounded-full bg-sand ring-8 ring-sand">
            {photoUrl ? (
              <img src={photoUrl} alt={`Foto de ${name}`} fetchPriority={priority ? 'high' : 'auto'} className="size-full object-cover object-top" />
            ) : (
              <Initials name={name} className="bg-navy-950 text-[64px] text-white" />
            )}
          </div>
          {logoUrl && (
            <img src={logoUrl} alt="" className="absolute -right-2 bottom-2 size-16 rounded-2xl bg-white object-contain p-2 shadow-[var(--shadow-float)]" />
          )}
        </div>
        <div className="text-center @min-[64rem]:text-left">
          <p className="text-[13px] font-semibold tracking-[0.2em] text-navy-800 uppercase">
            {title}
            {creci && <span className="text-slate"> · {creci}</span>}
          </p>
          <h1 id={headingId} className="mt-3 font-display text-[42px] leading-none font-extrabold tracking-[-0.04em] @min-[40rem]:text-[56px] @min-[64rem]:text-[64px]">
            {name}
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[19px] leading-snug text-navy-950/80 @min-[64rem]:mx-0">{tagline}</p>
          {headline && <p className="mx-auto mt-2 max-w-xl text-[15px] text-slate @min-[64rem]:mx-0">{headline}</p>}
          <Facts facts={facts} className="mt-5 justify-center text-slate @min-[64rem]:justify-start" iconClass="text-navy-800" />
          <div className="mt-7 flex flex-col justify-center gap-3 @min-[40rem]:flex-row @min-[64rem]:justify-start">{actions}</div>
        </div>
      </div>
      {contactBar && (
        <div className="relative border-t border-navy-950/10 bg-navy-950 text-white">
          <div className={cn('flex flex-wrap items-center gap-x-7 gap-y-3 py-4 text-[15px]', pad)}>{contactBar}</div>
        </div>
      )}
    </section>
  )
}
