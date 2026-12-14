import { useState, type FormEvent } from 'react'
import { isValidPhone, maskPhone } from '../lib/format'
import { sendLead } from '../lib/publicApi'
import { WhatsAppLink } from './Layout'

/**
 * Formulário de contato: cai direto nos Contatos do CRM dele na Impulsigo.
 * `property` liga o contato ao imóvel (pedido de visita).
 */
export function LeadForm({
  title,
  submitLabel = 'Enviar mensagem',
  property,
  defaultMessage = '',
}: {
  title?: string
  submitLabel?: string
  property?: { id: string; title: string }
  defaultMessage?: string
}) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState(defaultMessage)
  const [consent, setConsent] = useState(false)
  const [trap, setTrap] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [failure, setFailure] = useState('')

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (trap) return // robô preencheu o campo escondido
    const next: Record<string, string> = {}
    if (name.trim().length < 2) next.name = 'Escreva seu nome.'
    if (!isValidPhone(phone)) next.phone = 'Informe o WhatsApp com DDD, por exemplo (84) 99999-9999.'
    if (!consent) next.consent = 'Marque a autorização para podermos responder.'
    setErrors(next)
    if (Object.keys(next).length) return
    setState('sending')
    try {
      await sendLead({
        name,
        phone,
        message: message || (property ? `Quero visitar o imóvel ${property.title}.` : ''),
        channel: property ? 'visit_request' : 'info_request',
        propertyId: property?.id ?? null,
      })
      setState('sent')
    } catch (err) {
      setFailure(err instanceof Error ? err.message : 'Não deu para enviar agora.')
      setState('error')
    }
  }

  if (state === 'sent') {
    return (
      <div className="form" role="status">
        <p className="notice notice-ok">
          <b>Mensagem enviada.</b> A Legalize vai falar com você pelo WhatsApp {phone} em breve.
        </p>
        <WhatsAppLink text={property ? `Olá! Acabei de pedir uma visita ao imóvel ${property.title} pelo site.` : 'Olá! Acabei de enviar uma mensagem pelo site da Legalize.'} propertyId={property?.id ?? null}>
          Quer adiantar? Chame no WhatsApp
        </WhatsAppLink>
      </div>
    )
  }

  return (
    <form className="form" onSubmit={(e) => void submit(e)} noValidate>
      {title && <h3 style={{ fontSize: 22 }}>{title}</h3>}
      <label className="field">
        Seu nome
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={120} aria-invalid={Boolean(errors.name)} />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </label>
      <label className="field">
        WhatsApp
        <input
          value={phone}
          onChange={(e) => setPhone(maskPhone(e.target.value))}
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          placeholder="(84) 99999-9999"
          aria-invalid={Boolean(errors.phone)}
        />
        {errors.phone && <span className="field-error">{errors.phone}</span>}
      </label>
      <label className="field">
        {property ? 'Melhor dia e horário para a visita (opcional)' : 'O que você procura? (opcional)'}
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1500}
          placeholder={property ? 'Ex.: sábado pela manhã' : 'Ex.: casa de 2 quartos em São Gonçalo, até R$ 200 mil'}
        />
      </label>
      <label className="hp" aria-hidden="true">
        Não preencha
        <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
      </label>
      <label className="consent">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Autorizo a Legalize a entrar em contato comigo pelo WhatsApp sobre este pedido.</span>
      </label>
      {errors.consent && <span className="field-error">{errors.consent}</span>}
      {state === 'error' && <p className="notice notice-error">{failure}</p>}
      <button className="btn" type="submit" disabled={state === 'sending'}>
        {state === 'sending' ? 'Enviando…' : submitLabel}
      </button>
    </form>
  )
}
