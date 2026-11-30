// Páginas da Impulsigo: visitas (sem dados pessoais) e pedidos de contato entram no painel da Impulsigo
// pelas funções públicas track_event e submit_lead (validação e anti-abuso no banco).
// A chave abaixo é a pública (publishable): não dá acesso a dados.
;(function () {
  const SUPABASE_URL = 'https://nngmusfeumqwvmcjrgrz.supabase.co'
  const KEY = 'sb_publishable_caZOGPjL6UsIJqmI4zMH0A_oTSK5lb2'
  const TENANT = '00000000-0000-4000-8000-0000000000a1'
  const headers = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }
  const year = document.getElementById('year')
  if (year) year.textContent = new Date().getFullYear()

  function sessionId() {
    try {
      let id = sessionStorage.getItem('ipg-session')
      if (!id) {
        id = crypto.randomUUID()
        sessionStorage.setItem('ipg-session', id)
      }
      return id
    } catch {
      return null
    }
  }
  const params = new URLSearchParams(location.search)
  const utm = {}
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) if (params.get(k)) utm[k] = params.get(k)
  const rpc = (fn, body) => fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, { method: 'POST', headers, body: JSON.stringify(body) })
  const track = (type) =>
    rpc('track_event', { p_tenant_id: TENANT, p_event_type: type, p_session_id: sessionId(), p_path: location.pathname, p_referrer: document.referrer || null, p_utm: utm }).catch(() => {})

  track('page_view')
  document.querySelectorAll('a[href="#contato"]').forEach((a) => a.addEventListener('click', () => track('visit_request'), { once: true }))

  // Botões de plano já marcam o plano no formulário.
  document.querySelectorAll('[data-plan]').forEach((a) =>
    a.addEventListener('click', () => {
      const select = document.querySelector('#lead-form select[name="plan"]')
      if (select) select.value = a.getAttribute('data-plan')
    }),
  )

  const form = document.getElementById('lead-form')
  if (!form) return
  const msg = document.getElementById('form-msg')
  const show = (text, ok) => {
    msg.className = 'msg ' + (ok ? 'ok' : 'err')
    msg.textContent = text
  }
  const button = form.querySelector('button')
  const label = button.textContent
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const f = new FormData(form)
    if (f.get('website')) return // robô
    const name = String(f.get('name') || '').trim()
    const phone = String(f.get('phone') || '').replace(/\D/g, '')
    if (name.length < 2) return show('Informe seu nome.')
    if (phone.length < 10 || phone.length > 13) return show('Informe um WhatsApp com DDD.')
    if (!f.get('consent')) return show('Marque a autorização de contato para continuar.')
    const message = [
      'Produto: Impulsigo Corretor',
      f.get('plan') ? 'Plano de interesse: ' + f.get('plan') : '',
      f.get('city') ? 'Cidade: ' + f.get('city') : '',
      f.get('creci') ? 'CRECI: ' + f.get('creci') : '',
      f.get('message') ? 'Mensagem: ' + f.get('message') : '',
    ]
      .filter(Boolean)
      .join('\n')
    button.disabled = true
    button.textContent = 'Enviando…'
    try {
      const r = await rpc('submit_lead', {
        p_tenant_id: TENANT,
        p_channel: 'form',
        p_name: name,
        p_phone: phone,
        p_message: message,
        p_source: form.getAttribute('data-source') || 'impulsigo_site',
        p_page_path: location.pathname,
        p_referrer: document.referrer || null,
        p_session_id: sessionId(),
        p_utm: utm,
      })
      if (!r.ok) throw new Error(String(r.status))
      const leadId = await r.json()
      fetch(SUPABASE_URL + '/functions/v1/notify-lead', { method: 'POST', headers, body: JSON.stringify({ leadId }) }).catch(() => {})
      form.reset()
      show('Recebemos! Vamos falar com você pelo WhatsApp em breve.', true)
      button.textContent = 'Enviado'
    } catch {
      show('Não foi possível enviar agora. Tente de novo em instantes.')
      button.disabled = false
      button.textContent = label
    }
  })
})()
