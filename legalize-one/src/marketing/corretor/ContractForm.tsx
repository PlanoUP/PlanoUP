import { ArrowRight, CheckCircle2, MessageCircle, Sparkles } from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'
import { track } from '@/lib/analytics'
import { cn } from '@/utils/cn'
import { requestContract } from '../contract'
import { DRAFT_EVENT, draftSummary, loadDraft, type BuilderDraft } from '../handoff'
import { FOUNDERS_OFFER, PLANS, commercialWhatsappUrl } from '../offer'
import { Kicker, Reveal } from '../primitives'
import { PLAN_EVENT } from './actions'

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'sent' } | { kind: 'error'; text: string }

const input =
  'mt-1.5 h-12 w-full rounded-xl border border-white/15 bg-white/[0.06] px-3.5 text-[16px] text-white outline-none transition placeholder:text-white/35 focus:border-ipg-sky focus:ring-4 focus:ring-ipg-sky/15'

/**
 * Chamada final + pedido de contato. Envia um contato para a conta da Impulsigo (com consentimento);
 * não cria conta, não publica página e não cobra nada.
 */
export function ContractForm({ foundersVisible }: { foundersVisible: boolean }) {
  const uid = useId()
  const [draft, setDraft] = useState<BuilderDraft | null>(() => loadDraft())
  const [plan, setPlan] = useState('')
  const [name, setName] = useState(() => loadDraft()?.name ?? '')
  const [phone, setPhone] = useState(() => loadDraft()?.whatsapp ?? '')
  const [city, setCity] = useState(() => loadDraft()?.city ?? '')
  const [creci, setCreci] = useState(() => loadDraft()?.creci ?? '')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [includeDraft, setIncludeDraft] = useState(true)
  const [consent, setConsent] = useState(false)
  // Celular: só o essencial à vista (nome, WhatsApp e plano); o resto é opcional.
  const [more, setMore] = useState(false)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  // Personalizador e planos preenchem o formulário (sem sobrescrever o que a pessoa já digitou).
  useEffect(() => {
    const onDraft = () => {
      const d = loadDraft()
      setDraft(d)
      if (!d) return
      setName((v) => v || d.name)
      setPhone((v) => v || d.whatsapp)
      setCity((v) => v || d.city)
      setCreci((v) => v || d.creci)
    }
    const onPlan = (e: Event) => setPlan((e as CustomEvent<string>).detail)
    window.addEventListener(DRAFT_EVENT, onDraft)
    window.addEventListener(PLAN_EVENT, onPlan)
    return () => {
      window.removeEventListener(DRAFT_EVENT, onDraft)
      window.removeEventListener(PLAN_EVENT, onPlan)
    }
  }, [])

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    if ((form.elements.namedItem('website') as HTMLInputElement | null)?.value) return // anti-robô
    if (name.trim().length < 2) return setStatus({ kind: 'error', text: 'Informe seu nome.' })
    if (phone.replace(/\D/g, '').length < 10) return setStatus({ kind: 'error', text: 'Informe um WhatsApp com DDD.' })
    if (!consent) return setStatus({ kind: 'error', text: 'Marque a autorização de contato para enviar.' })
    setStatus({ kind: 'sending' })
    const extra = [message.trim(), includeDraft && draft ? draftSummary(draft) : ''].filter(Boolean).join('\n\n')
    const r = await requestContract({ name, phone, email, city, creci, plan: plan || undefined, message: extra || undefined, source: 'impulsigo_corretor' })
    if (r.ok) {
      track('contract_requested', { plan: plan || 'indefinido', with_preview: Boolean(includeDraft && draft) })
      track('lead_submitted', { source: 'impulsigo_corretor' })
      setStatus({ kind: 'sent' })
    } else {
      setStatus({
        kind: 'error',
        text: r.reason === 'not_configured' ? 'O envio não está disponível neste ambiente de testes.' : 'Não foi possível enviar agora. Tente de novo em instantes.',
      })
    }
  }

  const id = (k: string) => `${uid}-${k}`
  const whatsapp = commercialWhatsappUrl(plan, status.kind === 'sent' ? name : undefined)
  const onWhatsapp = (placement: string) => () => track('commercial_whatsapp_clicked', { placement, plan: plan || 'indefinido' })

  return (
    <section id="contratar" className="relative overflow-hidden bg-ipg-ink py-16 text-white sm:py-24 lg:py-32" aria-labelledby="contratar-titulo">
      <div aria-hidden="true" className="ipg-grid absolute inset-0" />
      <div aria-hidden="true" className="ipg-beam absolute -top-[20%] left-1/2 h-[80%] w-[60%] -translate-x-1/2 opacity-60" />
      <div className="relative mx-auto grid max-w-[1240px] gap-12 px-5 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <Reveal>
          <Kicker index="10" dark>
            Comece agora
          </Kicker>
          <h2 id="contratar-titulo" className="mt-5 font-display text-[40px] leading-[1] font-bold tracking-[-0.045em] sm:text-[64px]">
            Sua imagem profissional começa aqui.
          </h2>
          <p className="mt-6 max-w-[30rem] text-[17px] leading-relaxed text-white/65">
            Deixe seus dados e a Impulsigo fala com você pelo WhatsApp para mostrar a plataforma, tirar dúvidas e enviar a proposta.
          </p>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onWhatsapp('contratar')}
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-emerald-500 px-6 text-[15px] font-semibold text-white transition hover:bg-emerald-400"
            >
              <MessageCircle className="size-4" aria-hidden="true" />
              Prefere conversar agora? Chamar no WhatsApp
            </a>
          )}
          {draft && (
            <div className="mt-8 rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10">
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ipg-sky">
                <Sparkles className="size-4" aria-hidden="true" /> Sua prévia vai junto
              </p>
              <p className="mt-2 text-[14px] text-white/70">
                Modelo {draft.template.toUpperCase()}, paleta {draft.palette}
                {draft.name ? `, página de ${draft.name}` : ''}. As imagens não vão junto; você envia os arquivos depois.
              </p>
            </div>
          )}
        </Reveal>

        <Reveal>
          {status.kind === 'sent' ? (
            <div className="rounded-[28px] bg-white/[0.06] p-8 ring-1 ring-white/12" role="status">
              <CheckCircle2 className="size-10 text-emerald-300" aria-hidden="true" />
              <p className="mt-4 font-display text-[28px] font-bold tracking-[-0.03em]">Recebemos o seu pedido.</p>
              <p className="mt-2 text-[16px] leading-relaxed text-white/70">
                Vamos falar com você pelo WhatsApp em breve. Nenhuma página foi publicada e nada foi cobrado.
              </p>
              {whatsapp && (
                <a
                  href={whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onWhatsapp('pedido_enviado')}
                  className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-emerald-500 px-6 text-[15px] font-semibold text-white transition hover:bg-emerald-400"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  Quer adiantar? Chame no WhatsApp
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="grid gap-4 rounded-[28px] bg-white/[0.04] p-5 ring-1 ring-white/12 backdrop-blur sm:grid-cols-2 sm:p-8">
              <div className="sm:col-span-2">
                <label htmlFor={id('nome')} className="text-[13px] font-semibold">
                  Seu nome
                </label>
                <input id={id('nome')} value={name} onChange={(e) => setName(e.target.value.slice(0, 120))} autoComplete="name" required className={input} />
              </div>
              <div>
                <label htmlFor={id('tel')} className="text-[13px] font-semibold">
                  WhatsApp
                </label>
                <input id={id('tel')} type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value.slice(0, 20))} autoComplete="tel" placeholder="(84) 99999-9999" required className={input} />
              </div>
              <div>
                <label htmlFor={id('plano')} className="text-[13px] font-semibold">
                  Plano de interesse
                </label>
                <select id={id('plano')} value={plan} onChange={(e) => setPlan(e.target.value)} className={`${input} [&>option]:text-ipg-navy`}>
                  <option value="">Ainda não sei</option>
                  {PLANS.map((p) => (
                    <option key={p.id}>{p.name}</option>
                  ))}
                  {foundersVisible && <option>{FOUNDERS_OFFER.name}</option>}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setMore((v) => !v)}
                aria-expanded={more}
                className="inline-flex h-11 items-center gap-1.5 justify-self-start text-[14px] font-semibold text-ipg-sky sm:hidden"
              >
                {more ? 'Menos detalhes' : 'Adicionar cidade, CRECI e mensagem (opcional)'}
              </button>
              <div className={cn(!more && 'hidden sm:block')}>
                <label htmlFor={id('cidade')} className="text-[13px] font-semibold">
                  Cidade
                </label>
                <input id={id('cidade')} value={city} onChange={(e) => setCity(e.target.value.slice(0, 80))} autoComplete="address-level2" className={input} />
              </div>
              <div className={cn(!more && 'hidden sm:block')}>
                <label htmlFor={id('creci')} className="text-[13px] font-semibold">
                  CRECI <span className="font-normal text-white/60">(opcional)</span>
                </label>
                <input id={id('creci')} value={creci} onChange={(e) => setCreci(e.target.value.slice(0, 40))} className={input} />
              </div>
              <div className={cn('sm:col-span-2', !more && 'hidden sm:block')}>
                <label htmlFor={id('email')} className="text-[13px] font-semibold">
                  E-mail <span className="font-normal text-white/60">(opcional)</span>
                </label>
                <input id={id('email')} type="email" value={email} onChange={(e) => setEmail(e.target.value.slice(0, 120))} autoComplete="email" className={input} />
              </div>
              <div className={cn('sm:col-span-2', !more && 'hidden sm:block')}>
                <label htmlFor={id('msg')} className="text-[13px] font-semibold">
                  Quer contar algo? <span className="font-normal text-white/60">(opcional)</span>
                </label>
                <textarea
                  id={id('msg')}
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value.slice(0, 600))}
                  className={`${input} h-auto py-3`}
                />
              </div>
              <label className="sr-only" aria-hidden="true">
                Não preencha
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
              {draft && (
                <label className="flex items-start gap-3 text-[13.5px] text-white/75 sm:col-span-2">
                  <input type="checkbox" checked={includeDraft} onChange={(e) => setIncludeDraft(e.target.checked)} className="mt-0.5 size-4 accent-ipg-sky" />
                  Enviar junto os textos da prévia que montei (sem as imagens).
                </label>
              )}
              <label className="flex items-start gap-3 text-[13.5px] text-white/75 sm:col-span-2">
                <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} required className="mt-0.5 size-4 accent-ipg-sky" />
                Autorizo a Impulsigo a entrar em contato pelo WhatsApp e por e-mail sobre o Impulsigo Corretor.
              </label>
              <div className="sm:col-span-2" role="status" aria-live="polite">
                {status.kind === 'error' && <p className="text-[14px] font-medium text-red-300">{status.text}</p>}
              </div>
              <button
                type="submit"
                disabled={status.kind === 'sending'}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-full bg-white px-7 text-[16px] font-semibold text-ipg-navy transition hover:bg-ipg-ice disabled:opacity-60 sm:col-span-2"
              >
                {status.kind === 'sending' ? 'Enviando…' : 'Quero falar com a Impulsigo'}
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
              <p className="text-center text-[12px] text-white/60 sm:col-span-2">Sem cadastro automático, sem publicação e sem cobrança nesta etapa.</p>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  )
}
