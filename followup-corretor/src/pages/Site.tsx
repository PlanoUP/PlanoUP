import { Check, Copy, ExternalLink, Globe, MessageCircle, Sparkles } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useStore } from '../app/store.tsx'
import { Field, Loading } from '../components/ui.tsx'
import { checkoutHref, PRODUCT, supportLink } from '../config.ts'
import type { SiteSettings } from '../data/types.ts'

/** Tela de upgrade para o Pro (Essencial). Paga a diferença; nada é perdido. */
export function Upgrade({ compact }: { compact?: boolean }) {
  const { repo, toast } = useStore()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const href = checkoutHref('upgrade')
  async function claim() {
    setBusy(true)
    setMsg('')
    try {
      const r = await repo.claimUpgrade()
      if (r.ok) {
        toast('Pronto! Sua conta agora é Pro.')
        window.setTimeout(() => window.location.reload(), 800)
      } else setMsg(r.message ?? '')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Não deu certo agora.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className={`card upgrade${compact ? ' upgrade-compact' : ''}`} aria-labelledby="upgrade-t">
      <span className="upgrade-tag">
        <Sparkles size={16} aria-hidden="true" /> Plano Pro
      </span>
      <h2 id="upgrade-t">Seu site de corretor, ligado aos seus contatos</h2>
      {!compact && (
        <ul className="upgrade-list">
          <li>
            <Check size={18} aria-hidden="true" /> Página sua com foto, CRECI e WhatsApp
          </li>
          <li>
            <Check size={18} aria-hidden="true" /> Os imóveis que você cadastra aqui aparecem lá sozinhos, com fotos e valor
          </li>
          <li>
            <Check size={18} aria-hidden="true" /> Quem pede contato pelo site cai no seu funil como Novo, já ligado ao imóvel
          </li>
          <li>
            <Check size={18} aria-hidden="true" /> Mais 12 scripts de captação e reativação
          </li>
          <li>
            <Check size={18} aria-hidden="true" /> Prioridade no suporte pelo WhatsApp
          </li>
        </ul>
      )}
      <p className="upgrade-price">
        Pague só a diferença: <strong>R$ {PRODUCT.priceUpgrade}</strong>, uma vez. Seus contatos, imóveis e scripts continuam onde estão.
      </p>
      <div className="btn-row">
        {href ? (
          <a className="btn" href={href}>
            Fazer upgrade por R$ {PRODUCT.priceUpgrade}
          </a>
        ) : (
          <a className="btn btn-quiet" href={supportLink('Olá! Quero fazer o upgrade para o Pro do Follow-up do Corretor.')} target="_blank" rel="noreferrer">
            Upgrade abre em breve: falar no WhatsApp
          </a>
        )}
        {!repo.demo && (
          <button type="button" className="btn btn-quiet" onClick={() => void claim()} disabled={busy}>
            {busy ? 'Conferindo…' : 'Já paguei o upgrade'}
          </button>
        )}
      </div>
      <p className="muted upgrade-note">Use o mesmo e-mail da sua conta no pagamento. A conta vira Pro assim que o pagamento é aprovado.</p>
      {msg && <p className="notice notice-error">{msg}</p>}
    </section>
  )
}

/** Meu site (Pro): endereço, apresentação, no ar ou não, e o link para divulgar. */
export function Site() {
  const { pro, site, siteUrl, repo, run, reload, toast, profile } = useStore()
  const [form, setForm] = useState<SiteSettings | null>(site)
  useEffect(() => setForm(site), [site])

  if (!pro)
    return (
      <div className="page page-narrow">
        <header className="page-head">
          <h1>Meu site</h1>
        </header>
        <Upgrade />
      </div>
    )
  if (!form) return <Loading />

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!form) return
    await run(async () => {
      await repo.saveSite(form)
      await reload(['site'])
    }, 'Site salvo.')
  }
  const copy = async () => {
    if (!siteUrl) return
    try {
      await navigator.clipboard.writeText(siteUrl)
      toast('Link copiado.')
    } catch {
      toast('Não foi possível copiar neste navegador.', 'error')
    }
  }
  const share = siteUrl ? `https://wa.me/?text=${encodeURIComponent(`Veja os imóveis que estou trabalhando: ${siteUrl}`)}` : ''
  const base = repo.demo ? `${window.location.origin}/site-exemplo` : `${window.location.origin}/c/`

  return (
    <div className="page page-narrow">
      <header className="page-head">
        <h1>Meu site</h1>
      </header>
      <section className="card site-live" aria-labelledby="site-link">
        <h2 id="site-link" className="card-title">
          <Globe size={20} aria-hidden="true" /> {siteUrl ? 'Seu site está no ar' : 'Seu site está fora do ar'}
        </h2>
        {siteUrl ? (
          <>
            <p className="site-url">{siteUrl.replace(/^https?:\/\//, '')}</p>
            <div className="btn-row">
              <a className="btn" href={siteUrl} target="_blank" rel="noreferrer">
                <ExternalLink size={17} aria-hidden="true" /> Abrir site
              </a>
              <button type="button" className="btn btn-quiet" onClick={() => void copy()}>
                <Copy size={17} aria-hidden="true" /> Copiar link
              </button>
              <a className="btn btn-quiet" href={share} target="_blank" rel="noreferrer">
                <MessageCircle size={17} aria-hidden="true" /> Mandar no WhatsApp
              </a>
            </div>
            <p className="muted site-tip">
              Os imóveis disponíveis e reservados aparecem no site com as fotos. Vendidos saem sozinhos. Quem pedir contato pelo site aparece no Hoje como Novo.
            </p>
          </>
        ) : (
          <p className="muted">Ligue "Site no ar" abaixo e salve. Foto, CRECI e WhatsApp vêm do seu perfil, em "Mais".</p>
        )}
      </section>

      <form className="card form-grid" onSubmit={(e) => void save(e)} noValidate>
        <Field label="Endereço do site" hint={repo.demo ? 'Na demonstração o endereço é fixo.' : `${base}${form.slug ?? 'seu-nome'}`} full>
          <input
            value={form.slug ?? ''}
            onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-{2,}/g, '-').slice(0, 48) })}
            disabled={repo.demo}
            placeholder="carla-mendes"
            autoCapitalize="none"
            spellCheck={false}
          />
        </Field>
        <Field label="Frase de apresentação" hint="Aparece embaixo do seu nome." full>
          <input value={form.headline ?? ''} onChange={(e) => setForm({ ...form, headline: e.target.value || null })} maxLength={120} placeholder="Casas e apartamentos em Natal e Parnamirim" />
        </Field>
        <Field label="Sobre você (opcional)" full>
          <textarea rows={3} value={form.bio ?? ''} onChange={(e) => setForm({ ...form, bio: e.target.value || null })} maxLength={600} placeholder={`${profile?.name?.split(' ')[0] ?? 'Eu'} ajuda famílias a encontrar o imóvel certo…`} />
        </Field>
        <label className="switch field-full">
          <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
          <span>Site no ar</span>
        </label>
        <div className="form-actions field-full">
          <button className="btn">Salvar site</button>
        </div>
      </form>
    </div>
  )
}
