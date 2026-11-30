import { ArrowLeft, ArrowRight, Check, ChevronDown, Eye, ImagePlus, Lock, Monitor, PencilLine, Smartphone, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { BrokerTemplate } from '@/broker/BrokerHeroView'
import { track } from '@/lib/analytics'
import { useIsDesktop } from '@/hooks/useMediaQuery'
import { cn } from '@/utils/cn'
import { PALETTES, TEMPLATES } from '../demoData'
import { saveDraft } from '../handoff'
import { useInView } from '../hooks'
import { Kicker, Reveal, ScaledPage } from '../primitives'
import { SiteScreen } from '../screens/screens'
import { DEMO_SITE, type SiteConfig } from '../siteConfig'

/** Ponto de partida do personalizador: campos vazios, só o modelo e as cores escolhidos. */
const START: SiteConfig = {
  ...DEMO_SITE,
  name: '',
  creci: '',
  city: '',
  region: '',
  specialty: '',
  years: null,
  photo: null,
  logo: null,
  tagline: '',
  headline: '',
  whatsapp: '',
  instagram: '',
}

const STEPS = [
  { id: 'identificacao', label: 'Identificação', short: 'Você' },
  { id: 'foto', label: 'Foto e identidade', short: 'Foto' },
  { id: 'estilo', label: 'Estilo e cores', short: 'Estilo' },
  { id: 'previa', label: 'Pré-visualização', short: 'Prévia' },
  { id: 'solicitar', label: 'Solicitar', short: 'Pedir' },
] as const
type StepId = (typeof STEPS)[number]['id']

const MAX_IMAGE = 8 * 1024 * 1024

function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`
}

/**
 * "Veja como seria o seu site": o visitante preenche e vê a página real (mesmos componentes do site
 * publicado) mudar na hora. Tudo fica no navegador: nada é publicado, nenhuma conta é criada e as
 * imagens nunca são enviadas. Os botões finais levam ao contato comercial com os textos preenchidos.
 */
export function SiteBuilder() {
  const uid = useId()
  const [cfg, setCfg] = useState<SiteConfig>(START)
  const [palette, setPalette] = useState(PALETTES[0].id)
  const [device, setDevice] = useState<'desktop' | 'mobile'>(() => (window.matchMedia?.('(min-width: 1024px)').matches ? 'desktop' : 'mobile'))
  const [step, setStepRaw] = useState<StepId>('identificacao')
  const desktop = useIsDesktop()
  // Celular: alterna entre editar e ver a prévia grande (no computador, as duas ficam lado a lado).
  const [mode, setMode] = useState<'editar' | 'previa'>('editar')
  const setStep = (id: StepId) => {
    setStepRaw(id)
    if (!desktop) setMode(id === 'previa' ? 'previa' : 'editar')
  }
  const [imageError, setImageError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const started = useRef(false)
  const [sectionRef, near] = useInView<HTMLElement>({ rootMargin: '800px 0px', threshold: 0 })
  const urls = useRef<string[]>([])

  // Libera as imagens locais ao sair da página.
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), [])

  const set = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    if (!started.current) {
      started.current = true
      track('builder_started', { field: key })
    }
    setCfg((c) => ({ ...c, [key]: value }))
  }

  const pickImage = (key: 'photo' | 'logo', file: File | undefined) => {
    setImageError(null)
    if (!file) return
    if (!file.type.startsWith('image/')) return setImageError('Escolha um arquivo de imagem (JPG, PNG ou WebP).')
    if (file.size > MAX_IMAGE) return setImageError('Imagem muito grande. Use uma de até 8 MB.')
    const url = URL.createObjectURL(file)
    urls.current.push(url)
    set(key, url)
  }

  const choosePalette = (id: string) => {
    const p = PALETTES.find((x) => x.id === id)
    if (!p) return
    setPalette(id)
    set('primary', p.primary)
    set('secondary', p.secondary)
  }

  const chooseTemplate = (t: BrokerTemplate) => {
    set('template', t)
    track('builder_template_changed', { template: t })
  }

  const checks: [string, boolean][] = [
    ['Nome', Boolean(cfg.name.trim())],
    ['Foto', Boolean(cfg.photo)],
    ['CRECI', Boolean(cfg.creci.trim())],
    ['Cidade', Boolean(cfg.city.trim())],
    ['Regiões', Boolean(cfg.region.trim())],
    ['Especialidades', Boolean(cfg.specialty.trim())],
    ['Frase principal', Boolean(cfg.tagline.trim())],
    ['WhatsApp', cfg.whatsapp.replace(/\D/g, '').length >= 10],
  ]
  const progress = Math.round((checks.filter(([, ok]) => ok).length / checks.length) * 100)
  const stepIndex = STEPS.findIndex((s) => s.id === step)

  const finish = (cta: string) => {
    const { photo, logo, ...rest } = cfg
    saveDraft({ ...rest, hasPhoto: Boolean(photo), hasLogo: Boolean(logo), palette: PALETTES.find((p) => p.id === palette)?.label ?? 'Personalizada' })
    track('builder_completed', { cta, template: cfg.template, progress })
    setDone(true)
    document.getElementById('contratar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // O que aparece na prévia: campos vazios mostram o exemplo do personagem, para a página nunca ficar "quebrada".
  const preview: SiteConfig = {
    ...cfg,
    photo: cfg.photo ?? '/impulsigo/sua-foto.svg',
    name: cfg.name.trim() || 'Seu nome aqui',
    creci: cfg.creci.trim() ? (/creci/i.test(cfg.creci) ? cfg.creci.trim() : `CRECI ${cfg.creci.trim()}`) : 'CRECI 00000-F',
    city: cfg.city.trim() || 'Sua cidade',
    region: cfg.region || 'Bairros que você atende',
    specialty: cfg.specialty || 'Suas especialidades',
    tagline: cfg.tagline.trim() || 'Me chama e eu te ajudo a encontrar o imóvel ideal!',
    headline: cfg.headline.trim() || (cfg.specialty ? `Especialista em ${cfg.specialty.split(',')[0].trim().toLowerCase()}` : ''),
    whatsapp: cfg.whatsapp || '(00) 00000-0000',
  }

  const field = (id: string) => `${uid}-${id}`

  const panels: Record<StepId, ReactNode> = {
    identificacao: (
      <>

        <Field id={field('nome')} label="Seu nome profissional">
          <input id={field('nome')} value={cfg.name} onChange={(e) => set('name', e.target.value.slice(0, 60))} autoComplete="name" placeholder="Ex.: Lucas Andrade" className={input} />
        </Field>
        <Field id={field('titulo')} label="Como você se apresenta">
          <select id={field('titulo')} value={cfg.title} onChange={(e) => set('title', e.target.value)} className={input}>
            {['Corretor de imóveis', 'Corretora de imóveis', 'Consultor imobiliário', 'Consultora imobiliária'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id={field('creci')} label="CRECI">
            <input id={field('creci')} value={cfg.creci} onChange={(e) => set('creci', e.target.value.slice(0, 30))} placeholder="Ex.: 12345-F" className={input} />
          </Field>
          <Field id={field('anos')} label="Anos de experiência">
            <input
              id={field('anos')}
              inputMode="numeric"
              value={cfg.years ?? ''}
              onChange={(e) => {
                const n = Number(e.target.value.replace(/\D/g, '').slice(0, 2))
                set('years', n > 0 ? n : null)
              }}
              placeholder="Ex.: 5"
              className={input}
            />
          </Field>
        </div>

        <Field id={field('cidade')} label="Cidade principal">
          <input id={field('cidade')} value={cfg.city} onChange={(e) => set('city', e.target.value.slice(0, 50))} autoComplete="address-level2" placeholder="Ex.: Natal/RN" className={input} />
        </Field>
        <More label="Regiões e especialidades (opcional)">
        <Field id={field('regioes')} label="Regiões que você atende" hint="Separe por vírgula.">
          <input id={field('regioes')} value={cfg.region} onChange={(e) => set('region', e.target.value.slice(0, 160))} placeholder="Ex.: Ponta Negra, Capim Macio" className={input} />
        </Field>
        <Field id={field('esp')} label="Especialidades" hint="Separe por vírgula.">
          <input id={field('esp')} value={cfg.specialty} onChange={(e) => set('specialty', e.target.value.slice(0, 160))} placeholder="Ex.: Casas em condomínio, Primeiro imóvel" className={input} />
        </Field>
        <div className="flex flex-wrap gap-2">
          {['Alto padrão', 'Primeiro imóvel', 'Lançamentos', 'Locação', 'Terrenos', 'Imóveis comerciais'].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => set('specialty', cfg.specialty.includes(s) ? cfg.specialty : [cfg.specialty, s].filter(Boolean).join(', '))}
              className="rounded-full border border-ipg-navy/12 inline-flex min-h-11 items-center px-3.5 text-[13px] font-medium text-ipg-navy hover:border-ipg-blue"
            >
              + {s}
            </button>
          ))}
        </div>
              </More>
      </>
    ),
    foto: (
      <>
        <ImagePick label="Sua foto" hint="Fica só no seu navegador." value={cfg.photo} onPick={(f) => pickImage('photo', f)} onClear={() => set('photo', null)} />
      
        <Field id={field('frase')} label="Título principal" hint="A frase que o cliente lê primeiro.">
          <input id={field('frase')} value={cfg.tagline} onChange={(e) => set('tagline', e.target.value.slice(0, 80))} placeholder="Ex.: Seu próximo endereço começa aqui." className={input} />
        </Field>
        <ImagePick label="Logo (opcional)" hint="PNG com fundo transparente fica melhor." value={cfg.logo} onPick={(f) => pickImage('logo', f)} onClear={() => set('logo', null)} />
              <More label="Subtítulo, WhatsApp e Instagram (opcional)">
        <Field id={field('sub')} label="Subtítulo (opcional)">
          <input id={field('sub')} value={cfg.headline} onChange={(e) => set('headline', e.target.value.slice(0, 110))} placeholder="Ex.: Especialista em casas em condomínio em Natal" className={input} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id={field('whats')} label="WhatsApp">
            <input id={field('whats')} type="tel" inputMode="tel" value={cfg.whatsapp} onChange={(e) => set('whatsapp', maskPhone(e.target.value))} placeholder="(84) 99999-9999" className={input} />
          </Field>
          <Field id={field('insta')} label="Instagram">
            <input id={field('insta')} value={cfg.instagram} onChange={(e) => set('instagram', e.target.value.replace(/\s/g, '').slice(0, 31))} placeholder="@seuperfil" className={input} />
          </Field>
        </div>
              </More>
      </>
    ),
    estilo: (
      <>

        <fieldset>
          <legend className={labelCls}>Modelo</legend>
          <div className="mt-2 grid gap-2">
            {TEMPLATES.map((t) => (
              <label
                key={t.id}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-2xl border p-3 transition',
                  cfg.template === t.id ? 'border-ipg-blue bg-ipg-ice/60' : 'border-ipg-navy/12 hover:border-ipg-navy/30',
                )}
              >
                <input type="radio" name={field('tpl')} value={t.id} checked={cfg.template === t.id} onChange={() => chooseTemplate(t.id)} className="sr-only" />
                <TemplateThumb id={t.id} />
                <span>
                  <span className="block text-[13px] font-bold tracking-[0.12em]">{t.name}</span>
                  <span className="block text-[13px] text-ipg-mute">{t.tagline}</span>
                </span>
                {cfg.template === t.id && <Check className="ml-auto size-4 text-ipg-blue" aria-hidden="true" />}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className={labelCls}>Cores</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {PALETTES.map((p) => (
              <label
                key={p.id}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-[13px] font-medium',
                  palette === p.id ? 'border-ipg-blue ring-2 ring-ipg-blue/20' : 'border-ipg-navy/12',
                )}
              >
                <input type="radio" name={field('pal')} value={p.id} checked={palette === p.id} onChange={() => choosePalette(p.id)} className="sr-only" />
                <span className="flex" aria-hidden="true">
                  <span className="size-5 rounded-full ring-2 ring-white" style={{ background: p.primary }} />
                  <span className="-ml-1.5 size-5 rounded-full ring-2 ring-white" style={{ background: p.secondary }} />
                </span>
                {p.label}
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-[13px] text-ipg-mute">
            <label className="flex items-center gap-2">
              <input
                type="color"
                value={cfg.primary}
                onChange={(e) => {
                  setPalette('custom')
                  set('primary', e.target.value)
                }}
                className="size-8 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              Cor principal
            </label>
            <label className="flex items-center gap-2">
              <input
                type="color"
                value={cfg.secondary}
                onChange={(e) => {
                  setPalette('custom')
                  set('secondary', e.target.value)
                }}
                className="size-8 cursor-pointer rounded border-0 bg-transparent p-0"
              />
              Destaque
            </label>
          </div>
        </fieldset>
      </>
    ),
    previa: (
      <p className="text-[14.5px] leading-relaxed text-ipg-mute">
        {desktop
          ? 'A prévia ao lado já mostra tudo o que você preencheu. Troque entre computador e celular e entre os três modelos.'
          : 'Veja abaixo como a página fica no celular e no computador. Dá para trocar o modelo direto na prévia.'}
      </p>
    ),
    solicitar: (
      <div className="space-y-4">
        <ul className="divide-y divide-ipg-navy/8 rounded-2xl bg-ipg-paper px-4 text-[14px]">
          {[
            ['Nome', cfg.name || '—'],
            ['Cidade', cfg.city || '—'],
            ['Modelo', TEMPLATES.find((t) => t.id === cfg.template)?.name ?? ''],
            ['Cores', PALETTES.find((p) => p.id === palette)?.label ?? 'Personalizadas'],
            ['Foto', cfg.photo ? 'Escolhida (fica no seu aparelho)' : 'Ainda não'],
          ].map(([k, v]) => (
            <li key={k} className="flex justify-between gap-4 py-2.5">
              <span className="text-ipg-mute">{k}</span>
              <span className="truncate font-semibold text-ipg-navy">{v}</span>
            </li>
          ))}
        </ul>
        <div className="grid gap-2">
          <button type="button" onClick={() => finish('publicar')} className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-ipg-blue px-6 text-[15.5px] font-semibold text-white transition hover:bg-ipg-navy">
            Quero publicar meu site <ArrowRight className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => finish('solicitar')}
            className="inline-flex h-12 items-center justify-center rounded-full border border-ipg-navy/15 px-6 text-[14.5px] font-semibold text-ipg-navy hover:border-ipg-navy/40"
          >
            Solicitar minha página profissional
          </button>
          <p className="text-center text-[12px] leading-relaxed text-ipg-mute">
            {done ? 'Seus textos foram levados para o formulário de contato.' : 'Você revisa e envia o pedido no formulário. Nada é publicado automaticamente.'}
          </p>
        </div>
      </div>
    ),
  }

  const previewFrame = (
    <div className="flex flex-col rounded-[28px] bg-ipg-night p-3 shadow-[0_50px_100px_-50px_rgb(11_31_77/0.7)] ring-1 ring-ipg-navy/10 sm:p-4">
      {/* Barra da prévia */}
      <div className="flex flex-wrap items-center gap-2 pb-3 text-white">
        <div role="radiogroup" aria-label="Aparelho da prévia" className="flex rounded-full bg-white/8 p-1">
          {(
            [
              ['desktop', 'Computador', Monitor],
              ['mobile', 'Celular', Smartphone],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={device === id}
              onClick={() => setDevice(id)}
              className={cn('inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition', device === id ? 'bg-white text-ipg-navy' : 'text-white/70 hover:text-white')}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label="Modelo da página" className="flex rounded-full bg-white/8 p-1">
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={cfg.template === t.id}
              onClick={() => chooseTemplate(t.id)}
              className={cn(
                'h-11 rounded-full px-2.5 text-[11.5px] font-bold tracking-[0.1em] transition sm:px-3',
                cfg.template === t.id ? 'bg-ipg-sky text-ipg-ink' : 'text-white/70 hover:text-white',
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
        <span className="ml-auto hidden items-center gap-1.5 text-[11.5px] text-white/50 xl:inline-flex">
          <Lock className="size-3" aria-hidden="true" /> Prévia local · nada é publicado
        </span>
      </div>
      <div className="relative">
        {device === 'desktop' ? (
          <div className="overflow-hidden rounded-[14px] bg-white">
            <div className="flex items-center gap-2 border-b border-black/5 bg-[#f1f3f7] px-3 py-2" aria-hidden="true">
              <span className="flex gap-1">
                <span className="size-2 rounded-full bg-black/15" />
                <span className="size-2 rounded-full bg-black/15" />
                <span className="size-2 rounded-full bg-black/15" />
              </span>
              <span className="mx-auto truncate rounded-full bg-white px-4 py-0.5 text-[11px] text-black/65">seunome.com.br</span>
            </div>
            <div className="h-[clamp(320px,52vw,600px)] overflow-y-auto overscroll-contain [scrollbar-width:thin]" tabIndex={0} role="region" aria-label="Prévia da página no computador (role para ver mais)">
              <ScaledPage width={1280}>{near && <SiteScreen cfg={preview} />}</ScaledPage>
            </div>
          </div>
        ) : (
          <div className="mx-auto w-[min(100%,300px)] rounded-[2.4rem] bg-gradient-to-b from-[#2b3240] to-[#0e121a] p-[10px]">
            <div className="relative h-[520px] overflow-y-auto overscroll-contain rounded-[2rem] bg-white [scrollbar-width:none]" tabIndex={0} role="region" aria-label="Prévia da página no celular (role para ver mais)">
              <ScaledPage width={390}>{near && <SiteScreen cfg={preview} showProperties={2} />}</ScaledPage>
            </div>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <section ref={sectionRef} id="criar" className="scroll-mt-16 bg-ipg-paper py-16 sm:py-24 lg:py-32" aria-labelledby="criar-titulo">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <Kicker index="05">Personalize agora</Kicker>
            <h2 id="criar-titulo" className="mt-5 max-w-[16ch] font-display text-[38px] leading-[1.02] font-bold tracking-[-0.04em] sm:text-[58px]">
              Veja como seria o seu site.
            </h2>
          </div>
          <p className="max-w-[27rem] text-[16px] leading-relaxed text-ipg-mute">
            Preencha os campos e veja a página mudar na hora, com os mesmos componentes do site publicado. Sem cadastro e sem compromisso: nada é publicado e sua foto não sai do seu
            navegador.
          </p>
        </Reveal>

        <div className="mt-10 grid items-start gap-6 sm:mt-12 lg:grid-cols-[400px_1fr] lg:gap-8">
          {/* Celular: alternar entre editar e ver a prévia */}
          {!desktop && (
            <div role="radiogroup" aria-label="Modo do personalizador" className="sticky top-[64px] z-20 grid grid-cols-2 gap-1 rounded-full bg-white/90 p-1 shadow-[0_10px_30px_-20px_rgb(11_31_77/0.6)] ring-1 ring-ipg-navy/10 backdrop-blur">
              {(
                [
                  ['editar', 'Editar', PencilLine],
                  ['previa', 'Ver prévia', Eye],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={mode === id}
                  onClick={() => setMode(id)}
                  className={cn('inline-flex h-11 items-center justify-center gap-2 rounded-full text-[14.5px] font-semibold transition', mode === id ? 'bg-ipg-navy text-white' : 'text-ipg-navy')}
                >
                  <Icon className="size-4" aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          )}

          {/* Controles */}
          <div className={cn('rounded-[28px] bg-white p-5 shadow-[0_30px_60px_-40px_rgb(11_31_77/0.35)] ring-1 ring-ipg-navy/8 sm:p-6 lg:sticky lg:top-24', !desktop && mode === 'previa' && 'hidden')}>
            <div className="flex items-center justify-between gap-4">
              <p className="text-[13px] font-semibold text-ipg-navy">Sua página está {progress}% pronta</p>
              <span className="text-[12px] text-ipg-mute tabular-nums">
                Etapa {stepIndex + 1} de {STEPS.length}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ipg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-label="Progresso da página">
              <div className="h-full origin-left rounded-full bg-gradient-to-r from-ipg-blue to-ipg-sky transition-transform duration-500" style={{ transform: `scaleX(${progress / 100})` }} />
            </div>

            <div role="tablist" aria-label="Etapas" className="mt-5 grid grid-cols-5 gap-1 rounded-2xl bg-ipg-paper p-1">
              {STEPS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  id={field(`step-${s.id}`)}
                  aria-selected={step === s.id}
                  aria-controls={field('step-panel')}
                  aria-label={`${i + 1}. ${s.label}`}
                  onClick={() => setStep(s.id)}
                  className={cn('flex h-12 flex-col items-center justify-center rounded-xl text-[11.5px] leading-tight font-semibold transition', step === s.id ? 'bg-white text-ipg-navy shadow-sm' : 'text-ipg-mute hover:text-ipg-navy')}
                >
                  <span className="font-display text-[13px] tabular-nums">{i + 1}</span>
                  {s.short}
                </button>
              ))}
            </div>

            {/* Mini prévia ao vivo (celular, enquanto edita) */}
            {!desktop && step !== 'solicitar' && (
              <button type="button" onClick={() => setMode('previa')} className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-ipg-night p-2 pr-4 text-left text-white">
                <span className="relative block h-[118px] w-[66px] shrink-0 overflow-hidden rounded-xl bg-white">
                  <ScaledPage width={390}>{near && <SiteScreen cfg={preview} showProperties={0} />}</ScaledPage>
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-semibold">Prévia ao vivo</span>
                  <span className="block text-[12.5px] text-white/65">Muda enquanto você preenche. Toque para ver grande.</span>
                </span>
                <Eye className="ml-auto size-5 shrink-0 text-ipg-sky" aria-hidden="true" />
              </button>
            )}

            <div id={field('step-panel')} role="tabpanel" aria-labelledby={field(`step-${step}`)} className="mt-5 space-y-4" key={step}>
              <p className="font-display text-[19px] font-bold tracking-[-0.01em]">{STEPS[stepIndex].label}</p>
              {panels[step]}
              {imageError && (
                <p role="alert" className="text-[13px] font-medium text-red-600">
                  {imageError}
                </p>
              )}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-ipg-navy/8 pt-5">
              <button
                type="button"
                onClick={() => setStep(STEPS[Math.max(0, stepIndex - 1)].id)}
                disabled={stepIndex === 0}
                className="inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold text-ipg-navy disabled:opacity-30"
              >
                <ArrowLeft className="size-4" aria-hidden="true" /> Voltar
              </button>
              {stepIndex < STEPS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setStep(STEPS[stepIndex + 1].id)}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full bg-ipg-navy px-5 text-[14px] font-semibold text-white"
                >
                  {STEPS[stepIndex + 1].id === 'previa' ? 'Ver a prévia' : 'Próximo'} <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              ) : (
                <span className="text-[13px] font-semibold text-emerald-700">Pronto para enviar</span>
              )}
            </div>
            {step !== 'solicitar' && (
              <button type="button" onClick={() => setStep('solicitar')} className="mt-2 inline-flex min-h-11 w-full items-center justify-center text-[14px] font-semibold text-ipg-blue">
                Já quero solicitar a minha página →
              </button>
            )}
          </div>

          {/* Prévia */}
          <div className={cn('lg:sticky lg:top-24', !desktop && mode === 'editar' && 'hidden')}>
            {previewFrame}
            {!desktop && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setMode('editar')} className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-ipg-navy/15 bg-white text-[14.5px] font-semibold text-ipg-navy">
                  <PencilLine className="size-4" aria-hidden="true" /> Continuar editando
                </button>
                <button type="button" onClick={() => setStep('solicitar')} className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ipg-blue text-[14.5px] font-semibold text-white">
                  Solicitar <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

const input =
  'mt-1.5 h-12 w-full rounded-xl border border-ipg-navy/15 bg-white px-3.5 text-[16px] text-ipg-navy outline-none transition placeholder:text-ipg-mute/60 focus:border-ipg-blue focus:ring-4 focus:ring-ipg-blue/10'
const labelCls = 'text-[13px] font-semibold text-ipg-navy'

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={labelCls}>
        {label}
      </label>
      {children}
      {hint && <p className="mt-1 text-[12px] text-ipg-mute">{hint}</p>}
    </div>
  )
}

/** Campos opcionais escondidos até a pessoa pedir (formulário curto por padrão). */
function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group rounded-2xl ring-1 ring-ipg-navy/10">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 px-4 text-[14px] font-semibold text-ipg-navy [&::-webkit-details-marker]:hidden">
        {label}
        <ChevronDown className="size-4 text-ipg-blue transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="space-y-4 px-4 pb-4">{children}</div>
    </details>
  )
}

function ImagePick({ label, hint, value, onPick, onClear }: { label: string; hint: string; value: string | null; onPick: (f: File | undefined) => void; onClear: () => void }) {
  const id = useId()
  return (
    <div>
      <p className={labelCls}>{label}</p>
      <div className="mt-1.5 flex items-center gap-3">
        <label
          htmlFor={id}
          className="flex h-14 flex-1 cursor-pointer items-center gap-3 rounded-xl border border-dashed border-ipg-navy/20 px-3 text-[14px] text-ipg-mute transition hover:border-ipg-blue focus-within:border-ipg-blue focus-within:ring-4 focus-within:ring-ipg-blue/10"
        >
          {value ? <img src={value} alt="" className="size-10 rounded-lg object-cover object-top" /> : <ImagePlus className="size-5 text-ipg-blue" aria-hidden="true" />}
          <span className="min-w-0">
            <span className="block font-semibold text-ipg-navy">{value ? 'Trocar imagem' : 'Escolher imagem'}</span>
            <span className="block truncate text-[12px]">{hint}</span>
          </span>
          <input id={id} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => onPick(e.target.files?.[0])} />
        </label>
        {value && (
          <button type="button" onClick={onClear} aria-label={`Remover ${label.toLowerCase()}`} className="flex size-11 items-center justify-center rounded-full border border-ipg-navy/12 text-ipg-mute hover:text-ipg-navy">
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  )
}

/** Miniatura esquemática de cada modelo (só formas, sem texto). */
function TemplateThumb({ id }: { id: BrokerTemplate }) {
  return (
    <span aria-hidden="true" className="relative block h-12 w-16 shrink-0 overflow-hidden rounded-lg ring-1 ring-ipg-navy/10">
      {id === 'signature' && (
        <span className="absolute inset-0 bg-[#071b2e]">
          <span className="absolute top-2 left-2 h-1.5 w-6 rounded bg-white/80" />
          <span className="absolute top-5 left-2 h-1.5 w-5 rounded bg-[#d9b47a]" />
          <span className="absolute right-1.5 bottom-0 h-9 w-6 rounded-t-full bg-white/25" />
        </span>
      )}
      {id === 'modern' && (
        <span className="absolute inset-0 bg-gradient-to-br from-[#0b2a5b] to-[#2563eb]">
          <span className="absolute top-2 left-2 h-6 w-6 rounded-md bg-white/30" />
          <span className="absolute top-2 left-10 h-1.5 w-4 rounded bg-white/80" />
          <span className="absolute top-5 left-10 h-1.5 w-3 rounded bg-[#38bdf8]" />
          <span className="absolute inset-x-2 bottom-2 h-2 rounded bg-white/20" />
        </span>
      )}
      {id === 'essential' && (
        <span className="absolute inset-0 bg-white">
          <span className="absolute top-2 left-1/2 size-5 -translate-x-1/2 rounded-full bg-[#071b2e]/20" />
          <span className="absolute top-8 left-1/2 h-1.5 w-8 -translate-x-1/2 rounded bg-[#071b2e]/70" />
          <span className="absolute bottom-1.5 left-1/2 h-1.5 w-6 -translate-x-1/2 rounded-full bg-[#1f8a5b]" />
        </span>
      )}
    </span>
  )
}
