import { SITE } from '../config'
import { onlyDigits } from './format'
import { storageUrl, supabase } from './supabase'

/** Leitura pública (visitante): perfil, imóveis publicados e fotos, pelas mesmas funções do site da Impulsigo. */

export interface Profile {
  tenantId: string | null
  whatsapp: string
  email: string | null
  instagramUrl: string | null
  creci: string | null
  city: string
  state: string
  regions: string[]
  specialties: string[]
  tagline: string
}

export interface PublicProperty {
  id: string
  slug: string
  title: string
  type: string
  purpose: string | null
  price: number | null
  description: string | null
  neighborhood: string | null
  city: string | null
  state: string | null
  bedrooms: number | null
  suites: number | null
  bathrooms: number | null
  parking: number | null
  built_area: number | null
  total_area: number | null
  amenities: string[] | null
  featured: boolean | null
  cover: string | null
  published_at: string | null
}

export interface PublicPhoto {
  id: string
  url: string
  thumb: string | null
  alt: string | null
}

const F = SITE.fallback

export function fallbackProfile(): Profile {
  return { tenantId: null, whatsapp: F.whatsapp, email: F.email, instagramUrl: F.instagramUrl, creci: F.creci, city: F.city, state: F.state, regions: [...F.regions], specialties: [...F.specialties], tagline: F.tagline }
}

export async function loadProfile(): Promise<Profile> {
  if (!supabase) return fallbackProfile()
  const { data, error } = await supabase.rpc('get_broker_profile', { p_slug: SITE.brokerSlug })
  if (error || !data) return fallbackProfile()
  const d = data as Record<string, unknown>
  const list = (v: unknown, def: readonly string[]) => (Array.isArray(v) && v.length ? (v as string[]) : [...def])
  return {
    tenantId: (d.tenantId as string) ?? null,
    whatsapp: onlyDigits((d.whatsapp as string) || F.whatsapp),
    email: (d.email as string) || F.email,
    instagramUrl: (d.instagramUrl as string) || F.instagramUrl,
    creci: (d.creci as string) || F.creci,
    city: (d.city as string) || F.city,
    state: (d.state as string) || F.state,
    regions: list(d.regions, F.regions),
    specialties: list(d.specialties, F.specialties),
    tagline: (d.tagline as string) || F.tagline,
  }
}

const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))

export async function loadProperties(): Promise<{ properties: PublicProperty[]; photos: Map<string, PublicPhoto[]> }> {
  const empty = { properties: [], photos: new Map<string, PublicPhoto[]>() }
  if (!supabase) return empty
  const [props, media] = await Promise.all([
    supabase.rpc('get_broker_properties', { p_slug: SITE.brokerSlug }),
    supabase.rpc('get_broker_media', { p_slug: SITE.brokerSlug }),
  ])
  if (props.error) throw new Error('Não foi possível carregar os imóveis agora.')
  const photos = new Map<string, PublicPhoto[]>()
  const mediaRows = ((media.data ?? []) as Record<string, unknown>[])
    .filter((m) => (m.kind ?? 'photo') === 'photo')
    .sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || Number(a.position ?? 0) - Number(b.position ?? 0))
  for (const m of mediaRows) {
    const meta = (m.metadata ?? {}) as { thumb?: string }
    const photo: PublicPhoto = {
      id: m.id as string,
      url: (m.url as string) || storageUrl((m.storage_path as string) ?? ''),
      thumb: meta.thumb ? storageUrl(meta.thumb) : null,
      alt: (m.alt as string) ?? null,
    }
    const key = m.property_id as string
    photos.set(key, [...(photos.get(key) ?? []), photo])
  }
  const properties = ((props.data ?? []) as Record<string, unknown>[])
    .map((r) => ({
      id: r.id as string,
      slug: r.slug as string,
      title: r.title as string,
      type: r.type as string,
      purpose: (r.purpose as string) ?? null,
      price: num(r.price),
      description: (r.description as string) ?? null,
      neighborhood: (r.neighborhood as string) ?? null,
      city: (r.city as string) ?? null,
      state: (r.state as string) ?? null,
      bedrooms: num(r.bedrooms),
      suites: num(r.suites),
      bathrooms: num(r.bathrooms),
      parking: num(r.parking),
      built_area: num(r.built_area),
      total_area: num(r.total_area),
      amenities: (r.amenities as string[]) ?? null,
      featured: (r.featured as boolean) ?? null,
      // Cards usam a miniatura da capa (mais leve); sem ela, a capa gravada ou a primeira foto.
      cover: photos.get(r.id as string)?.[0]?.thumb || (r.cover_image_url as string) || photos.get(r.id as string)?.[0]?.url || null,
      published_at: (r.published_at as string) ?? null,
    }))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || (b.published_at ?? '').localeCompare(a.published_at ?? ''))
  return { properties, photos }
}

/* ---------- Origem da visita (mesmo formato do site da Impulsigo) ---------- */

function sessionId(): string {
  try {
    const key = 'legalize-session'
    let id = sessionStorage.getItem(key)
    if (!id) {
      id = crypto.randomUUID()
      sessionStorage.setItem(key, id)
    }
    return id
  } catch {
    return 'sem-sessao'
  }
}

function utm(): Record<string, string> {
  const out: Record<string, string> = {}
  const params = new URLSearchParams(window.location.search)
  for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content']) {
    const v = params.get(k)
    if (v) out[k] = v.slice(0, 100)
  }
  return out
}

type EventType = 'page_view' | 'property_view' | 'whatsapp_click' | 'gallery_interaction' | 'search'

/** Registra no painel dele (Resultados): visitas, imóveis vistos e cliques no WhatsApp. Nunca atrapalha a navegação. */
export function track(tenantId: string | null, type: EventType, propertyId: string | null = null): void {
  if (!supabase || !tenantId) return
  void supabase
    .rpc('track_event', {
      p_tenant_id: tenantId,
      p_event_type: type,
      p_property_id: propertyId,
      p_session_id: sessionId(),
      p_path: window.location.pathname.slice(0, 300),
      p_referrer: document.referrer ? document.referrer.slice(0, 300) : null,
      p_utm: utm(),
      p_metadata: { site: 'legalize' },
    })
    .then(() => undefined, () => undefined)
}

export interface LeadInput {
  name: string
  phone: string
  email?: string
  message: string
  channel: 'info_request' | 'visit_request'
  propertyId?: string | null
}

/** Envia o contato direto para o CRM dele na Impulsigo (Contatos → Novo). */
export async function sendLead(input: LeadInput): Promise<void> {
  if (!supabase) throw new Error('Envio indisponível no momento. Fale pelo WhatsApp.')
  const { data, error } = await supabase.rpc('submit_broker_lead', {
    p_broker_slug: SITE.brokerSlug,
    p_channel: input.channel,
    p_property_id: input.propertyId ?? null,
    p_name: input.name.trim(),
    p_phone: onlyDigits(input.phone),
    p_email: input.email?.trim() || null,
    p_message: input.message.trim().slice(0, 2000) || null,
    p_page_path: window.location.pathname,
    p_referrer: document.referrer ? document.referrer.slice(0, 300) : null,
    p_session_id: sessionId(),
    p_utm: utm(),
  })
  if (error) throw new Error('Não deu para enviar agora. Tente de novo ou fale pelo WhatsApp.')
  // Aviso por e-mail (quando o envio estiver configurado). Sem esperar e sem afetar o visitante.
  void supabase.functions.invoke('notify-lead', { body: { leadId: String(data) } }).catch(() => undefined)
}
