import {
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  ChevronLeft,
  Globe,
  Heart,
  Home,
  Inbox,
  LayoutDashboard,
  MapPin,
  Phone,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import { BrokerHeroView } from '@/broker/BrokerHeroView'
import { PropertyCard } from '@/components/properties/PropertyCard'
import { PropertySpecs } from '@/components/properties/PropertySpecs'
import { WhatsAppIcon } from '@/components/ui/WhatsAppIcon'
import { DailyChart } from '@/dashboard/DailyChart'
import { LeadBoard } from '@/dashboard/LeadBoard'
import type { Lead, LeadStatus } from '@/dashboard/leadsApi'
import { LEAD_STATUS_ORDER } from '@/dashboard/leadsApi'
import { themeVariables } from '@/tenant/theme'
import type { Property } from '@/types/property'
import { cn } from '@/utils/cn'
import { formatLocation, formatPropertyPrice } from '@/utils/format'
import { DEMO_PERSON, demoDaily, demoLeads, demoProperties, heroFacts } from '../demoData'
import { DEMO_SITE, type SiteConfig } from '../siteConfig'

/** Aplica as cores do corretor só dentro da prévia (mesmo mecanismo do site real). */
export function SiteTheme({ cfg, children, className }: { cfg: Pick<SiteConfig, 'primary' | 'secondary'>; children: ReactNode; className?: string }) {
  return (
    <div className={cn('bg-white font-sans text-navy-950', className)} style={themeVariables(cfg.primary, cfg.secondary) as CSSProperties}>
      {children}
    </div>
  )
}

const list = (text: string) =>
  text
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6)

function HeroActions({ light = false }: { light?: boolean }) {
  return (
    <>
      <span className="inline-flex h-13 items-center justify-center gap-2.5 rounded-full bg-[#1f8a5b] px-7 text-[15.5px] font-semibold text-white shadow-[var(--shadow-float)]">
        <WhatsAppIcon className="size-5" />
        Falar comigo no WhatsApp
      </span>
      <span
        className={cn(
          'inline-flex h-13 items-center justify-center gap-2 rounded-full border px-6 text-[15px] font-semibold',
          light ? 'border-navy-950/20 text-navy-950' : 'border-white/30 text-white',
        )}
      >
        <Share2 className="size-4" aria-hidden="true" />
        Compartilhar perfil
      </span>
    </>
  )
}

/** Site público do corretor: topo real + vitrine com os cartões reais de imóveis. */
export function SiteScreen({ cfg = DEMO_SITE, showProperties = 3 }: { cfg?: SiteConfig; showProperties?: number }) {
  const props = demoProperties.slice(0, showProperties)
  const regions = list(cfg.region)
  const specialties = list(cfg.specialty)
  return (
    <SiteTheme cfg={cfg}>
      <BrokerHeroView
        template={cfg.template}
        priority={false}
        name={cfg.name || 'Seu nome'}
        title={cfg.title || 'Corretor de imóveis'}
        tagline={cfg.tagline || 'Me chama que eu te ajudo a encontrar o imóvel ideal!'}
        headline={cfg.headline}
        facts={heroFacts(cfg.city, cfg.years, demoProperties.length)}
        photoUrl={cfg.photo}
        logoUrl={cfg.logo}
        creci={cfg.creci}
        actions={<HeroActions light={cfg.template === 'essential'} />}
        contactBar={
          <>
            <span className="inline-flex items-center gap-2 font-semibold">
              <Phone className="size-[18px] text-gold-400" aria-hidden="true" />
              {cfg.whatsapp || '(00) 00000-0000'}
            </span>
            {cfg.instagram && <span className="font-semibold">@{cfg.instagram.replace(/^@/, '')}</span>}
            <span className="ml-auto hidden text-[14px] font-semibold text-white/80 @min-[40rem]:inline">Ver meus imóveis ↓</span>
          </>
        }
      />
      <section className="@container bg-white py-12">
        <div className="mx-auto max-w-[1280px] px-4 @min-[40rem]:px-6 @min-[64rem]:px-10">
          <p className="eyebrow text-gold-600">Portfólio</p>
          <h2 className="mt-3 font-display text-[30px] font-bold tracking-[-0.03em] @min-[40rem]:text-[36px]">Imóveis selecionados por mim</h2>
          <div className="mt-8 grid gap-6 @min-[40rem]:grid-cols-2 @min-[64rem]:grid-cols-3">
            {props.map((p) => (
              <PropertyCard key={p.id} property={p} />
            ))}
          </div>
        </div>
      </section>
      {(regions.length > 0 || specialties.length > 0) && (
        <section className="@container bg-sand py-10">
          <div className="mx-auto grid max-w-[1280px] gap-6 px-4 @min-[40rem]:px-6 @min-[64rem]:grid-cols-2 @min-[64rem]:px-10">
            {[
              ['Especialidades', specialties],
              ['Regiões atendidas', regions],
            ].map(([label, items]) => (
              <div key={label as string}>
                <p className="eyebrow text-slate">{label as string}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(items as string[]).map((t) => (
                    <span key={t} className="rounded-full bg-white px-4 py-2 text-[14px] font-medium shadow-[var(--shadow-card)]">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </SiteTheme>
  )
}

/** Catálogo: barra de busca e filtros reais do site + cartões. */
export function CatalogScreen() {
  return (
    <SiteTheme cfg={DEMO_SITE} className="@container min-h-full bg-sand">
      <div className="flex items-center justify-between border-b border-navy-950/8 bg-white px-8 py-4">
        <span className="flex items-center gap-3">
          <img src={DEMO_PERSON.photo} alt="" className="size-10 rounded-full bg-sand object-cover object-top" />
          <span>
            <span className="block text-[15px] font-bold">{DEMO_PERSON.name}</span>
            <span className="block text-[12px] text-slate">Corretor de imóveis · {DEMO_PERSON.creci}</span>
          </span>
        </span>
        <span className="flex gap-6 text-[14px] font-medium text-slate">
          <span>Início</span>
          <span className="text-navy-950 underline decoration-gold-500 decoration-2 underline-offset-8">Imóveis</span>
          <span>Sobre</span>
          <span>Contato</span>
        </span>
      </div>
      <div className="px-8 py-8">
        <h2 className="font-display text-[34px] font-bold tracking-[-0.03em]">Encontre seu próximo imóvel</h2>
        <div className="mt-5 flex gap-3">
          <span className="flex h-12 flex-1 items-center gap-3 rounded-full bg-white px-5 text-[15px] text-slate shadow-[var(--shadow-card)]">
            <Search className="size-4" aria-hidden="true" /> Bairro, cidade ou código
          </span>
          {['Comprar', 'Casa', '3+ quartos'].map((f) => (
            <span key={f} className="flex h-12 items-center rounded-full bg-white px-5 text-[14px] font-semibold shadow-[var(--shadow-card)]">
              {f}
            </span>
          ))}
          <span className="flex h-12 items-center gap-2 rounded-full bg-navy-950 px-5 text-[14px] font-semibold text-white">
            <SlidersHorizontal className="size-4" aria-hidden="true" /> Filtros
          </span>
        </div>
        <div className="mt-8 grid grid-cols-3 gap-6">
          {demoProperties.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </div>
    </SiteTheme>
  )
}

/** Página individual do imóvel (galeria, preço, características e contato). */
export function PropertyScreen({ property = demoProperties[0] }: { property?: Property }) {
  const [main, ...rest] = property.gallery
  return (
    <SiteTheme cfg={DEMO_SITE} className="min-h-full">
      <div className="flex items-center gap-3 border-b border-navy-950/8 px-8 py-4 text-[14px] font-semibold text-slate">
        <ChevronLeft className="size-4" aria-hidden="true" /> Imóveis de {DEMO_PERSON.name}
        <span className="ml-auto flex gap-2">
          <span className="flex size-10 items-center justify-center rounded-full border border-navy-950/10">
            <Heart className="size-4" aria-hidden="true" />
          </span>
          <span className="flex size-10 items-center justify-center rounded-full border border-navy-950/10">
            <Share2 className="size-4" aria-hidden="true" />
          </span>
        </span>
      </div>
      <div className="grid grid-cols-[2fr_1fr] gap-3 px-8 pt-6">
        <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-sand-200">
          <img src={main?.src} alt="" className="size-full object-cover" />
          {property.tourEnabled && (
            <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-[#1f8a5b] px-4 py-2 text-[13px] font-bold text-white">
              <Sparkles className="size-4" aria-hidden="true" /> Tour 360° disponível
            </span>
          )}
        </div>
        <div className="grid gap-3">
          {rest.slice(0, 2).map((img) => (
            <div key={img.src} className="overflow-hidden rounded-2xl bg-sand-200">
              <img src={img.src} alt="" className="size-full object-cover" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[2fr_1fr] gap-8 px-8 py-8">
        <div>
          <p className="flex items-center gap-1.5 text-[14px] text-slate">
            <MapPin className="size-4" aria-hidden="true" /> {formatLocation(property.location)}
          </p>
          <h2 className="mt-2 font-display text-[34px] font-bold tracking-[-0.03em]">{property.title}</h2>
          <PropertySpecs property={property} size="md" className="mt-4" />
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-navy-950/75">{property.description}</p>
        </div>
        <div className="h-fit rounded-2xl bg-white p-6 shadow-[var(--shadow-float)] ring-1 ring-navy-950/5">
          <p className="text-[13px] text-slate">Valor</p>
          <p className="font-display text-[30px] font-bold">{formatPropertyPrice(property)}</p>
          <span className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full bg-[#1f8a5b] text-[15px] font-semibold text-white">
            <WhatsAppIcon className="size-5" /> Quero visitar
          </span>
          <span className="mt-3 flex h-12 items-center justify-center rounded-full border border-navy-950/15 text-[15px] font-semibold">Agendar visita</span>
        </div>
      </div>
    </SiteTheme>
  )
}

const PANEL_NAV: { label: string; icon: LucideIcon }[] = [
  { label: 'Visão geral', icon: LayoutDashboard },
  { label: 'Meus imóveis', icon: Home },
  { label: 'Meus contatos', icon: Inbox },
  { label: 'Agenda', icon: CalendarClock },
  { label: 'Meu site', icon: Globe },
  { label: 'Materiais', icon: BookOpenCheck },
  { label: 'Resultados', icon: BarChart3 },
]

/** Moldura do painel do corretor (mesmas cores, menu e cabeçalho do painel real). */
export function PanelShell({ active, children, badge = 3 }: { active: string; children: ReactNode; badge?: number }) {
  return (
    <div className="flex min-h-full flex-col bg-sand font-sans text-navy-950">
      <div className="flex items-center justify-between border-b border-navy-950/8 bg-white px-7 py-4">
        <span>
          <span className="block font-display text-[20px] font-extrabold tracking-[-0.02em]">LUCAS ANDRADE</span>
          <span className="block text-[9px] tracking-[0.2em] text-slate">CRECI 00000-F (DEMONSTRAÇÃO)</span>
        </span>
        <span className="text-right">
          <span className="block text-[14px] font-semibold">{DEMO_PERSON.name}</span>
          <span className="block text-[12px] text-slate">Corretor autônomo</span>
        </span>
      </div>
      <div className="flex flex-1 gap-6 p-6">
        <nav className="w-[200px] shrink-0 space-y-1">
          {PANEL_NAV.map((n) => (
            <span
              key={n.label}
              className={cn(
                'flex h-11 items-center gap-3 rounded-xl px-4 text-[14.5px] font-semibold',
                n.label === active ? 'bg-navy-950 text-white' : 'text-navy-950',
              )}
            >
              <n.icon className="size-[18px]" aria-hidden="true" />
              {n.label}
              {n.label === 'Meus contatos' && badge > 0 && (
                <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-gold-500 text-[11px] font-bold text-navy-950">{badge}</span>
              )}
            </span>
          ))}
        </nav>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  )
}

export function KpiTile({ label, value, delta, className }: { label: string; value: string; delta?: string; className?: string }) {
  return (
    <div className={cn('rounded-2xl bg-white p-4 shadow-[var(--shadow-card)]', className)}>
      <p className="text-[12.5px] text-slate">{label}</p>
      <p className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] tabular-nums">{value}</p>
      {delta && <p className="text-[12px] font-semibold text-tour">{delta} vs período anterior</p>}
    </div>
  )
}

/** Visão geral do painel: boas-vindas, alerta de contatos novos, indicadores e gráfico real. */
export function OverviewScreen() {
  const daily = demoDaily(30)
  const visitors = daily.reduce((a, d) => a + d.visitors, 0)
  const contacts = daily.reduce((a, d) => a + d.contacts, 0)
  return (
    <PanelShell active="Visão geral">
      <p className="font-display text-[28px] font-bold tracking-[-0.02em]">Olá, Lucas!</p>
      <p className="text-[14px] text-slate">Corretor autônomo · dados ilustrativos</p>
      <div className="mt-4 flex items-center gap-4 rounded-2xl bg-navy-950 p-4 text-white">
        <span className="flex size-11 items-center justify-center rounded-full bg-gold-500 text-navy-950">
          <Inbox className="size-5" aria-hidden="true" />
        </span>
        <span>
          <span className="block font-display text-[18px] font-bold">3 contatos novos</span>
          <span className="block text-[13px] text-white/70">8 em aberto · na sua carteira</span>
        </span>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-3">
        <KpiTile label="Visitantes (30 dias)" value={visitors.toLocaleString('pt-BR')} delta="+18%" />
        <KpiTile label="Imóveis vistos" value={(visitors * 2).toLocaleString('pt-BR')} delta="+21%" />
        <KpiTile label="Contatos recebidos" value={String(contacts)} delta="+26%" />
        <KpiTile label="Visitas agendadas" value="9" />
      </div>
      <div className="mt-4 rounded-2xl bg-white p-4 shadow-[var(--shadow-card)]">
        <p className="mb-2 font-display text-[16px] font-bold">Visitantes por dia</p>
        <DailyChart data={daily} />
      </div>
    </PanelShell>
  )
}

/** Funil (Kanban) real do painel com contatos fictícios. */
export function CrmScreen({ leads = demoLeads(), stages = LEAD_STATUS_ORDER.slice(0, 6) as LeadStatus[] }: { leads?: Lead[]; stages?: LeadStatus[] }) {
  const byId = new Map(demoProperties.map((p) => [p.id, p]))
  return (
    <PanelShell active="Meus contatos">
      <p className="font-display text-[28px] font-bold tracking-[-0.02em]">Funil de vendas</p>
      <LeadBoard
        stages={stages}
        leads={leads}
        propertyOf={(l) => {
          const p = l.property_id ? byId.get(l.property_id) : undefined
          return p ? { title: p.title, code: null } : undefined
        }}
        onMove={() => undefined}
        linkTo={null}
      />
    </PanelShell>
  )
}

/** Resultados: indicadores + gráfico diário + origem dos visitantes. */
export function ResultsScreen() {
  const daily = demoDaily(30)
  const visitors = daily.reduce((a, d) => a + d.visitors, 0)
  const sources = [
    ['Instagram', 0.38],
    ['Google', 0.24],
    ['WhatsApp', 0.16],
    ['Placa (QR Code)', 0.08],
  ] as const
  return (
    <PanelShell active="Resultados">
      <p className="font-display text-[28px] font-bold tracking-[-0.02em]">Resultados</p>
      <p className="text-[14px] text-slate">Como o site está trazendo interesse · dados ilustrativos</p>
      <div className="mt-4 grid grid-cols-[1.6fr_1fr] gap-4">
        <div className="rounded-2xl bg-white p-4 shadow-[var(--shadow-card)]">
          <DailyChart data={daily} />
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-[var(--shadow-card)]">
          <p className="font-display text-[16px] font-bold">De onde vêm os visitantes</p>
          <div className="mt-4 space-y-4">
            {sources.map(([label, share]) => (
              <div key={label}>
                <p className="flex justify-between text-[13.5px]">
                  <span>{label}</span>
                  <span className="font-semibold tabular-nums">{Math.round(visitors * share)}</span>
                </p>
                <div className="mt-1.5 h-2 rounded-full bg-sand">
                  <div className="h-2 rounded-full bg-navy-800" style={{ width: `${share * 100 / 0.38}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </PanelShell>
  )
}
