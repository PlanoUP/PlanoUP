import { useState, type FormEvent } from 'react'
import { isValidPhone, maskPhone } from '../lib/format'
import { sendLead } from '../lib/publicApi'
import { PRICE_RANGES, slugCity, type SearchQuery } from '../lib/search'
import { WhatsAppLink } from './Layout'
import { useProfile } from './ProfileContext'

const TYPES = ['Casa', 'Apartamento', 'Terreno', 'Tanto faz']
const ROOMS = ['1', '2', '3+', 'Tanto faz']

function Chips({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className="chips">
      <legend>{label}</legend>
      {options.map((o) => (
        <label key={o} className={value === o ? 'is-on' : ''}>
          <input type="radio" name={label} value={o} checked={value === o} onChange={() => onChange(o)} />
          {o}
        </label>
      ))}
    </fieldset>
  )
}

/**
 * Atendimento personalizado: a pessoa diz o que procura em poucos toques e o pedido cai no CRM da
 * Legalize, com a busca já descrita. Usado quando a vitrine está vazia ou a busca não encontrou nada.
 */
export function WishForm({ initial, dark = false }: { initial?: Partial<SearchQuery>; dark?: boolean }) {
  const profile = useProfile()
  const [tipo, setTipo] = useState('Casa')
  const [quartos, setQuartos] = useState('2')
  const [cidade, setCidade] = useState(initial?.cidade ?? '')
  const [preco, setPreco] = useState(initial?.preco ?? '')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [consent, setConsent] = useState(false)
  const [trap, setTrap] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [failure, setFailure] = useState('')

  const cityLabel = profile.regions.find((r) => slugCity(r) === cidade) ?? ''
  const range = PRICE_RANGES.find((r) => r.id === preco)
  const summary = [
    tipo !== 'Tanto faz' ? tipo.toLowerCase() : 'imóvel',
    quartos !== 'Tanto faz' ? `com ${quartos === '3+' ? '3 ou mais' : quartos} ${quartos === '1' ? 'quarto' : 'quartos'}` : '',
    cityLabel ? `em ${cityLabel}` : 'em qualquer cidade da região',
    range?.id ? range.label.charAt(0).toLowerCase() + range.label.slice(1) : '',
    initial?.bairro?.trim() ? `bairro ${initial.bairro.trim()}` : '',
  ]
    .filter(Boolean)
    .join(', ')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (trap) return
    const next: Record<string, string> = {}
    if (name.trim().length < 2) next.name = 'Escreva seu nome.'
    if (!isValidPhone(phone)) next.phone = 'Informe o WhatsApp com DDD.'
    if (!consent) next.consent = 'Marque a autorização para podermos responder.'
    setErrors(next)
    if (Object.keys(next).length) return
    setState('sending')
    try {
      await sendLead({ name, phone, message: `Procuro: ${summary}.`, channel: 'info_request' })
      setState('sent')
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Não deu para enviar agora.')
      setState('error')
    }
  }

  if (state === 'sent') {
    return (
      <div className={`wish${dark ? ' wish-dark' : ''}`} role="status">
        <p className="wish-done">Pedido recebido.</p>
        <p>A Legalize vai procurar {summary} e falar com você pelo WhatsApp.</p>
        <WhatsAppLink text={`Olá! Acabei de pedir pelo site: ${summary}.`}>Quer adiantar? Chame no WhatsApp</WhatsAppLink>
      </div>
    )
  }

  return (
    <form className={`wish${dark ? ' wish-dark' : ''}`} onSubmit={(e) => void submit(e)} noValidate>
      <Chips label="Tipo" options={TYPES} value={tipo} onChange={setTipo} />
      <Chips label="Quartos" options={ROOMS} value={quartos} onChange={setQuartos} />
      <div className="wish-row">
        <label className="field">
          Cidade
          <select value={cidade} onChange={(e) => setCidade(e.target.value)}>
            <option value="">Qualquer uma</option>
            {profile.regions.map((r) => (
              <option key={r} value={slugCity(r)}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Até quanto
          <select value={preco} onChange={(e) => setPreco(e.target.value)}>
            {PRICE_RANGES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="wish-row">
        <label className="field">
          Seu nome
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} aria-invalid={Boolean(errors.name)} />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </label>
        <label className="field">
          WhatsApp
          <input value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(84) 99999-9999" aria-invalid={Boolean(errors.phone)} />
          {errors.phone && <span className="field-error">{errors.phone}</span>}
        </label>
      </div>
      <label className="hp" aria-hidden="true">
        Não preencha
        <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
      </label>
      <label className="consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Autorizo a Legalize a falar comigo pelo WhatsApp sobre este pedido.</span>
      </label>
      {errors.consent && <span className="field-error">{errors.consent}</span>}
      {state === 'error' && <p className="notice notice-error">{failure}</p>}
      <button className="btn btn-pen" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? 'Enviando…' : 'Quero esse atendimento'}
      </button>
    </form>
  )
}
