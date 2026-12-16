import { EXAMPLE_PHOTOS, EXAMPLE_PROPERTIES, examplePhoto } from '../data/examples.ts'
import { AppError, storageUrl, supabase } from '../lib/supabase.ts'

export interface SiteBroker {
  name: string
  photo: string | null
  creci: string | null
  city: string | null
  whatsapp: string | null
  headline: string | null
  bio: string | null
}

export interface SiteProperty {
  id: string
  title: string
  type: string
  purpose: string
  price: number | null
  neighborhood: string | null
  city: string | null
  bedrooms: number
  bathrooms: number
  parking: number
  area: number | null
  description: string | null
  photos: { full: string; thumb: string }[]
}

export interface SiteSource {
  demo: boolean
  slug: string
  load(): Promise<{ broker: SiteBroker; properties: SiteProperty[] } | null>
  sendLead(input: { propertyId: string | null; name: string; phone: string; message: string }): Promise<void>
}

type Row = Record<string, unknown>
const num = (v: unknown) => (v == null ? null : Number(v))

/** Site real: usa as mesmas funções públicas do site do corretor do Impulsigo. */
export function publicSource(slug: string): SiteSource {
  return {
    demo: false,
    slug,
    async load() {
      if (!supabase) throw new AppError('Site sem conexão no momento.')
      const [p, props, media] = await Promise.all([
        supabase.rpc('get_broker_profile', { p_slug: slug }),
        supabase.rpc('get_broker_properties', { p_slug: slug }),
        supabase.rpc('get_broker_media', { p_slug: slug }),
      ])
      if (p.error || props.error) throw new AppError('Não foi possível abrir o site agora.')
      const b = p.data as Row | null
      if (!b) return null
      const byProp = new Map<string, { full: string; thumb: string; pos: number; cover: boolean }[]>()
      for (const m of (media.data ?? []) as Row[]) {
        if (m.kind !== 'photo') continue
        const full = (m.url as string) || storageUrl((m.storage_path as string) ?? '')
        const thumb = (m.metadata as { thumb?: string } | null)?.thumb
        const list = byProp.get(m.property_id as string) ?? []
        list.push({ full, thumb: thumb ? storageUrl(thumb) : full, pos: Number(m.position ?? 0), cover: Boolean(m.is_cover) })
        byProp.set(m.property_id as string, list)
      }
      const properties = ((props.data ?? []) as Row[]).map((r) => {
        const photos = (byProp.get(r.id as string) ?? []).sort((a, z) => Number(z.cover) - Number(a.cover) || a.pos - z.pos)
        if (!photos.length && r.cover_image_url) photos.push({ full: r.cover_image_url as string, thumb: r.cover_image_url as string, pos: 0, cover: true })
        return {
          id: r.id as string,
          title: r.title as string,
          type: r.type as string,
          purpose: r.purpose as string,
          price: num(r.price),
          neighborhood: (r.neighborhood as string) ?? null,
          city: (r.city as string) ?? null,
          bedrooms: Number(r.bedrooms ?? 0),
          bathrooms: Number(r.bathrooms ?? 0),
          parking: Number(r.parking ?? 0),
          area: num(r.built_area),
          description: (r.description as string) ?? null,
          photos: photos.map(({ full, thumb }) => ({ full, thumb })),
        }
      })
      return {
        broker: {
          name: b.name as string,
          photo: (b.photoUrl as string) ?? null,
          creci: (b.creci as string) ?? null,
          city: (b.city as string) ?? null,
          whatsapp: (b.whatsapp as string) ?? null,
          headline: (b.headline as string) ?? null,
          bio: (b.bio as string) ?? null,
        },
        properties,
      }
    },
    async sendLead({ propertyId, name, phone, message }) {
      if (!supabase) throw new AppError('Site sem conexão no momento.')
      const { error } = await supabase.rpc('submit_broker_lead', {
        p_broker_slug: slug,
        p_channel: propertyId ? 'info_request' : 'form',
        p_property_id: propertyId,
        p_name: name,
        p_phone: phone,
        p_message: message || null,
        p_page_path: window.location.pathname,
        p_referrer: document.referrer || null,
        p_utm: Object.fromEntries([...new URLSearchParams(window.location.search)].filter(([k]) => k.startsWith('utm_'))),
      })
      if (error) throw new AppError(/rate|too many/i.test(error.message) ? 'Muitos envios seguidos. Tente de novo em alguns minutos.' : 'Não foi possível enviar agora. Chame no WhatsApp.')
    },
  }
}

/** Site de exemplo: corretora e imóveis fictícios, nada é enviado. */
export function demoSource(): SiteSource {
  return {
    demo: true,
    slug: 'exemplo',
    async load() {
      return {
        broker: {
          name: 'Carla Mendes',
          photo: null,
          creci: '00000-F (exemplo)',
          city: 'Natal/RN',
          whatsapp: null,
          headline: 'Casas e apartamentos em Natal e Parnamirim',
          bio: 'Corretora fictícia, criada para mostrar como fica o site do plano Pro. Os imóveis abaixo são exemplos.',
        },
        properties: EXAMPLE_PROPERTIES.filter((p) => p.state !== 'vendido').map((p, i) => ({
          id: `exemplo-${i}`,
          title: p.title,
          type: p.type,
          purpose: p.purpose,
          price: p.price,
          neighborhood: p.neighborhood,
          city: p.city,
          bedrooms: p.bedrooms,
          bathrooms: p.bathrooms,
          parking: p.parking,
          area: p.area,
          description: (p.notes ?? '').replace(/^Exemplo\.\s*/, '') || null,
          photos: EXAMPLE_PHOTOS[i].map((n) => ({ full: examplePhoto(n), thumb: examplePhoto(n, true) })),
        })),
      }
    },
    async sendLead() {
      await new Promise((r) => setTimeout(r, 400))
    },
  }
}
