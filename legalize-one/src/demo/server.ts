import { buildTables, demoMetrics, DEMO, type Row, type Tables } from './fixtures'
import { exitDemo } from './mode'

/**
 * "Banco" da demonstração: responde às chamadas que o app faria ao Supabase (REST, RPC, Auth),
 * a partir de dados fictícios em memória. Mudanças (etapa de um contato, "Meu site", contato enviado
 * pelo site) valem só nesta aba e somem ao sair da demonstração.
 */

const STORE_KEY = 'impulsigo:demo:store'
export const DEMO_URL = 'https://demo.impulsigo.invalid'

let tables: Tables | null = null

function db(): Tables {
  if (tables) return tables
  try {
    const saved = sessionStorage.getItem(STORE_KEY)
    if (saved) tables = JSON.parse(saved) as Tables
  } catch {
    tables = null
  }
  tables ??= buildTables()
  return tables
}

function persist() {
  try {
    sessionStorage.setItem(STORE_KEY, JSON.stringify(tables))
  } catch {
    // sem espaço: segue só em memória
  }
}

// ---------------------------------------------------------------------------------------------
// Sessão fictícia (o painel acha que há um usuário logado)
// ---------------------------------------------------------------------------------------------
const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
export const demoUser = {
  id: DEMO.userId,
  aud: 'authenticated',
  role: 'authenticated',
  email: DEMO.email,
  user_metadata: { full_name: DEMO.name },
  app_metadata: {},
  factors: [],
  created_at: '2026-01-01T00:00:00Z',
}
export function demoSession() {
  const exp = Math.floor(Date.now() / 1000) + 7 * 86_400
  const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: DEMO.userId, exp, aal: 'aal1', role: 'authenticated', amr: [{ method: 'password', timestamp: 1 }] })}.demo`
  return { access_token: jwt, refresh_token: 'demo', expires_at: exp, expires_in: 7 * 86_400, token_type: 'bearer', user: demoUser }
}

// ---------------------------------------------------------------------------------------------
// PostgREST simplificado: filtros eq/neq/in/is/gte/lte/ilike, order, limit, single
// ---------------------------------------------------------------------------------------------
const RESERVED = new Set(['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'])

function matches(row: Row, col: string, expr: string): boolean {
  const dot = expr.indexOf('.')
  const op = expr.slice(0, dot)
  const raw = decodeURIComponent(expr.slice(dot + 1))
  const v = row[col]
  const s = v === null || v === undefined ? null : String(v)
  switch (op) {
    case 'eq':
      return s === raw
    case 'neq':
      return s !== raw
    case 'is':
      return raw === 'null' ? v === null || v === undefined : String(v) === raw
    case 'in':
      return raw.replace(/^\(|\)$/g, '').split(',').map((x) => x.replace(/^"|"$/g, '')).includes(s ?? '')
    case 'gte':
      return s !== null && s >= raw
    case 'lte':
      return s !== null && s <= raw
    case 'gt':
      return s !== null && s > raw
    case 'lt':
      return s !== null && s < raw
    case 'ilike': {
      const re = new RegExp(`^${raw.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/[%*]/g, '.*')}$`, 'i')
      return s !== null && re.test(s)
    }
    default:
      return true
  }
}

function applyQuery(rows: Row[], params: URLSearchParams): Row[] {
  let out = rows.filter((r) => [...params.entries()].every(([k, v]) => RESERVED.has(k) || matches(r, k, v)))
  const order = params.get('order')
  if (order) {
    const keys = order.split(',').map((o) => {
      const [col, dir, nulls] = o.split('.')
      return { col, desc: dir === 'desc', nullsFirst: nulls === 'nullsfirst' }
    })
    out = [...out].sort((a, b) => {
      for (const k of keys) {
        const x = a[k.col]
        const y = b[k.col]
        if (x === y) continue
        if (x === null || x === undefined) return k.nullsFirst ? -1 : 1
        if (y === null || y === undefined) return k.nullsFirst ? 1 : -1
        const c = typeof x === 'number' && typeof y === 'number' ? x - y : String(x) < String(y) ? -1 : 1
        return k.desc ? -c : c
      }
      return 0
    })
  }
  const offset = Number(params.get('offset') ?? 0)
  const limit = params.get('limit')
  return out.slice(offset, limit ? offset + Number(limit) : undefined)
}

function json(body: unknown, init: { status?: number; count?: number; head?: boolean } = {}): Response {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (init.count !== undefined) headers['content-range'] = `0-${Math.max(0, init.count - 1)}/${init.count}`
  return new Response(init.head ? null : JSON.stringify(body), { status: init.status ?? 200, headers })
}

function respondRows(rows: Row[], req: Request, head = false): Response {
  if ((req.headers.get('accept') ?? '').includes('vnd.pgrst.object')) {
    if (rows.length !== 1)
      return json({ code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: `The result contains ${rows.length} rows` }, { status: 406 })
    return json(rows[0])
  }
  return json(rows, { count: rows.length, head })
}

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`)

// ---------------------------------------------------------------------------------------------
// Funções (RPC)
// ---------------------------------------------------------------------------------------------
function publicBrokerProps(): Row[] {
  return db().properties.filter((p) => p.status === 'published')
}

function rpc(name: string, args: Row): unknown {
  const t = db()
  const broker = t.brokers[0]
  const settings = t.tenant_settings[0]
  switch (name) {
    case 'resolve_tenant':
      return [{ tenant_id: DEMO.tenantId, slug: DEMO.accountSlug }]
    case 'get_tenant_profile':
      return [{ ...settings, slug: DEMO.accountSlug }]
    case 'get_broker_profile':
      if (args.p_slug !== broker.profile_slug || !broker.public_profile) return null
      return {
        brokerId: broker.id,
        tenantId: DEMO.tenantId,
        slug: broker.profile_slug,
        isDemo: true,
        name: broker.name,
        creci: broker.creci,
        photoUrl: broker.photo_url,
        coverUrl: broker.cover_url,
        logoUrl: broker.logo_url,
        professionalTitle: broker.professional_title,
        tagline: broker.tagline,
        headline: broker.headline,
        bio: broker.bio,
        city: broker.city,
        state: broker.state,
        yearsExperience: broker.years_experience,
        specialties: broker.specialties,
        regions: broker.regions,
        languages: broker.languages,
        highlights: broker.highlights,
        whatsapp: broker.whatsapp,
        phone: broker.phone,
        email: broker.email,
        instagramUrl: broker.instagram_url,
        accentColor: broker.accent_color,
        socialLinks: broker.social_links,
        seoDescription: broker.seo_description,
        account: { kind: 'solo', slug: DEMO.accountSlug, name: `${DEMO.name} (demonstração)`, logoUrl: null, primaryColor: null, secondaryColor: null },
      }
    case 'get_broker_properties':
    case 'get_published_properties':
      return publicBrokerProps()
    case 'get_broker_media':
    case 'get_published_media': {
      const ids = new Set(publicBrokerProps().map((p) => p.id))
      return t.property_media.filter((m) => ids.has(m.property_id))
    }
    case 'get_broker_testimonials':
      return t.broker_testimonials
    case 'tenant_entitlements':
      return {
        plan: 'corretor_premium',
        limits: { max_properties: 150, max_users: 2, max_brokers: 1 },
        features: { model3d: true, virtual_tour: true, analytics_advanced: true, reports: true, premium_listings: true, custom_domain: false, qr_codes: true, support: 'priority' },
        usage: { properties: t.properties.filter((p) => p.status !== 'archived').length, users: 1, brokers: 1 },
      }
    case 'tenant_metrics':
      return demoMetrics(t, Number(args.p_days ?? 30))
    case 'submit_broker_lead':
    case 'submit_lead': {
      const lead = {
        id: uuid(),
        tenant_id: DEMO.tenantId,
        broker_id: DEMO.brokerId,
        property_id: args.p_property_id ?? null,
        name: args.p_name ?? null,
        phone: args.p_phone ?? null,
        email: args.p_email ?? null,
        message: args.p_message ?? null,
        channel: args.p_channel ?? 'form',
        status: 'new',
        source: 'site do corretor',
        page_path: args.p_page_path ?? null,
        referrer: null,
        utm_source: null,
        utm_medium: null,
        utm_campaign: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }
      t.leads.unshift(lead)
      persist()
      return lead.id
    }
    default:
      // track_event e demais: aceitos e ignorados
      return null
  }
}

// ---------------------------------------------------------------------------------------------
// Tabelas
// ---------------------------------------------------------------------------------------------
async function table(name: string, req: Request, params: URLSearchParams): Promise<Response> {
  const t = db()
  const rows = (t[name] ??= [])
  const method = req.method.toUpperCase()

  if (method === 'GET' || method === 'HEAD') return respondRows(applyQuery(rows, params), req, method === 'HEAD')

  if (method === 'POST') {
    const body = (await req.json()) as Row | Row[]
    const now = new Date().toISOString()
    const inserted = (Array.isArray(body) ? body : [body]).map((r) => ({ id: uuid(), created_at: now, updated_at: now, ...r }))
    rows.push(...inserted)
    persist()
    return respondRows(inserted, req)
  }

  if (method === 'PATCH') {
    const patch = (await req.json()) as Row
    const hit = applyQuery(rows, params)
    for (const r of hit) Object.assign(r, patch, { updated_at: new Date().toISOString() })
    persist()
    return respondRows(hit, req)
  }

  if (method === 'DELETE') {
    const hit = new Set(applyQuery(rows, params))
    t[name] = rows.filter((r) => !hit.has(r))
    persist()
    return respondRows([...hit], req)
  }

  return json({ message: 'not supported in demo' }, { status: 405 })
}

// ---------------------------------------------------------------------------------------------
// Ponto de entrada: substitui o `fetch` do cliente Supabase
// ---------------------------------------------------------------------------------------------
export async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const req = new Request(input, init)
  const url = new URL(req.url)
  const path = url.pathname

  if (path.startsWith('/auth/v1/')) {
    if (path.endsWith('/logout')) {
      exitDemo()
      return new Response(null, { status: 204 })
    }
    if (path.endsWith('/user')) return json(demoUser)
    if (path.includes('factors')) return json({ all: [], totp: [], phone: [] })
    return json(demoSession())
  }

  if (path.startsWith('/rest/v1/rpc/')) {
    const name = path.slice('/rest/v1/rpc/'.length)
    let args: Row = {}
    if (req.method === 'POST') {
      const text = await req.text()
      args = text ? (JSON.parse(text) as Row) : {}
    } else {
      args = Object.fromEntries([...url.searchParams.entries()].filter(([k]) => k.startsWith('p_')))
    }
    const result = rpc(name, args)
    if (Array.isArray(result)) return respondRows(applyQuery(result as Row[], url.searchParams), req)
    return json(result)
  }

  if (path.startsWith('/rest/v1/')) return table(path.slice('/rest/v1/'.length), req, url.searchParams)

  if (path.startsWith('/storage/v1/'))
    return json({ statusCode: '403', error: 'demo', message: 'Envio de arquivos desligado na demonstração.' }, { status: 403 })

  if (path.startsWith('/functions/v1/')) return json({ members: [] })

  return json({ message: 'not found' }, { status: 404 })
}
