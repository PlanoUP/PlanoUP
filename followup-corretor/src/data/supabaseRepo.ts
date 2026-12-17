import { extOf, prepareAvatar, preparePhoto } from '../lib/image.ts'
import { stageFromDb, stageToDb, tempFromDb, tempToDb } from '../lib/followup.ts'
import { AppError, fail, requireSupabase, storagePrefix, storageUrl } from '../lib/supabase.ts'
import { DEFAULT_SCRIPTS } from './defaultScripts.ts'
import type {
  Account,
  HistoryItem,
  Interest,
  Lead,
  LeadInput,
  Outcome,
  Photo,
  Profile,
  Property,
  PropertyInput,
  Repo,
  Script,
  ScriptStage,
  SiteSettings,
} from './types.ts'
import { DEFAULT_SCRIPTS_PRO } from './defaultScripts.ts'

const EXAMPLE_TAG = 'exemplo'
const EXAMPLE_CODE = 'EXEMPLO'
const BUCKET = 'property-media'
const LEAD_COLUMNS = 'id, name, phone, source, status, interest, deal_value, preferences, next_follow_up_at, last_contact_at, created_at, tags'
const PROPERTY_COLUMNS =
  'id, code, title, type, purpose, status, reserved, price, neighborhood, city, bedrooms, bathrooms, parking, built_area, description, cover_image_url, updated_at'

type Row = Record<string, unknown>

function toLead(r: Row): Lead {
  return {
    id: r.id as string,
    name: (r.name as string) || 'Sem nome',
    phone: (r.phone as string) ?? null,
    source: (r.source as string) ?? null,
    stage: stageFromDb(r.status as string),
    temperature: tempFromDb((r.interest as string) ?? null),
    value: r.deal_value == null ? null : Number(r.deal_value),
    notes: (r.preferences as string) ?? null,
    nextAt: (r.next_follow_up_at as string) ?? null,
    lastContactAt: (r.last_contact_at as string) ?? null,
    createdAt: r.created_at as string,
    example: ((r.tags as string[]) ?? []).includes(EXAMPLE_TAG),
  }
}

function leadPayload(i: Partial<LeadInput>): Row {
  const p: Row = {}
  if (i.name !== undefined) p.name = i.name.trim()
  if (i.phone !== undefined) p.phone = i.phone
  if (i.source !== undefined) p.source = i.source?.trim().slice(0, 60) || null
  if (i.stage !== undefined) p.status = stageToDb(i.stage)
  if (i.temperature !== undefined) p.interest = tempToDb(i.temperature)
  if (i.value !== undefined) p.deal_value = i.value
  if (i.notes !== undefined) p.preferences = i.notes?.trim().slice(0, 1000) || null
  if (i.nextAt !== undefined) p.next_follow_up_at = i.nextAt
  return p
}

function toProperty(r: Row): Property {
  return {
    id: r.id as string,
    title: r.title as string,
    type: r.type as string,
    purpose: r.purpose === 'aluguel' ? 'aluguel' : 'venda',
    neighborhood: (r.neighborhood as string) ?? null,
    city: (r.city as string) ?? null,
    price: r.price == null ? null : Number(r.price),
    bedrooms: Number(r.bedrooms ?? 0),
    bathrooms: Number(r.bathrooms ?? 0),
    parking: Number(r.parking ?? 0),
    area: r.built_area == null ? null : Number(r.built_area),
    notes: (r.description as string) ?? null,
    state: r.status === 'sold' || r.status === 'rented' ? 'vendido' : r.reserved ? 'reservado' : 'disponivel',
    cover: (r.cover_image_url as string) ?? null,
    example: r.code === EXAMPLE_CODE,
    updatedAt: r.updated_at as string,
  }
}

function slugify(text: string): string {
  const base = text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/, '')
  return `${base || 'imovel'}-${crypto.randomUUID().slice(0, 6)}`
}

/** No Pro, disponível e reservado aparecem no site (published); no Essencial ficam só no app (draft). */
function propertyPayload(i: PropertyInput, pro: boolean): Row {
  return {
    title: i.title.trim(),
    type: i.type,
    purpose: i.purpose,
    neighborhood: i.neighborhood?.trim() || null,
    city: i.city?.trim() || null,
    price: i.price,
    bedrooms: i.bedrooms,
    bathrooms: i.bathrooms,
    parking: i.parking,
    built_area: i.area,
    description: i.notes?.trim() || null,
    status: i.state === 'vendido' ? 'sold' : pro ? 'published' : 'draft',
    reserved: i.state === 'reservado',
    hide_exact_address: true,
  }
}

const seededKey = (tenantId: string) => `fc-scripts-seeded:${tenantId}`

export class SupabaseRepo implements Repo {
  readonly demo = false
  private readonly acc: Account
  constructor(account: Account) {
    this.acc = account
  }
  account(): Account {
    return this.acc
  }
  private get db() {
    return requireSupabase()
  }

  /* ---------- Contatos ---------- */
  async listLeads(): Promise<Lead[]> {
    const { data, error } = await this.db.from('leads').select(LEAD_COLUMNS).eq('tenant_id', this.acc.tenantId).order('created_at', { ascending: false }).limit(3000)
    if (error) fail(error)
    return (data ?? []).map(toLead)
  }
  async createLead(input: LeadInput, example = false): Promise<Lead> {
    const { data, error } = await this.db
      .from('leads')
      .insert({
        ...leadPayload(input),
        tenant_id: this.acc.tenantId,
        broker_id: this.acc.brokerId,
        channel: 'whatsapp',
        tags: example ? [EXAMPLE_TAG] : [],
      })
      .select(LEAD_COLUMNS)
      .single()
    if (error) fail(error)
    return toLead(data as Row)
  }
  async updateLead(id: string, input: Partial<LeadInput>): Promise<void> {
    const { error } = await this.db.from('leads').update(leadPayload(input)).eq('tenant_id', this.acc.tenantId).eq('id', id)
    if (error) fail(error)
  }
  async deleteLead(id: string): Promise<void> {
    const { error } = await this.db.from('leads').delete().eq('tenant_id', this.acc.tenantId).eq('id', id)
    if (error) fail(error)
  }
  async registerOutcome(id: string, outcome: Outcome, next: string | null, note: string | null): Promise<void> {
    const { error } = await this.db.rpc('followup_register_outcome', { p_lead_id: id, p_outcome: outcome, p_next: next, p_note: note })
    if (error) fail(error)
  }
  async history(id: string): Promise<HistoryItem[]> {
    const [events, notes] = await Promise.all([
      this.db.from('lead_events').select('id, kind, detail, created_at').eq('lead_id', id).in('kind', ['created', 'status', 'contact']).order('created_at', { ascending: false }).limit(100),
      this.db.from('lead_notes').select('id, body, created_at').eq('lead_id', id).order('created_at', { ascending: false }).limit(100),
    ])
    if (events.error) fail(events.error)
    if (notes.error) fail(notes.error)
    const items: HistoryItem[] = []
    for (const e of events.data ?? []) {
      const d = (e.detail ?? {}) as Record<string, string>
      const base = { id: `e${e.id}`, at: e.created_at as string }
      if (e.kind === 'created') items.push({ ...base, kind: 'created' })
      else if (e.kind === 'status') items.push({ ...base, kind: 'stage', stage: stageFromDb(d.to) })
      else items.push({ ...base, kind: 'contact', outcome: (d.outcome as Outcome) ?? undefined, text: d.note ?? null })
    }
    for (const n of notes.data ?? []) items.push({ id: `n${n.id}`, at: n.created_at as string, kind: 'note', text: n.body as string })
    return items.sort((a, b) => b.at.localeCompare(a.at))
  }
  async addNote(id: string, text: string): Promise<void> {
    const { error } = await this.db.from('lead_notes').insert({ tenant_id: this.acc.tenantId, lead_id: id, author_id: this.acc.userId, body: text.trim().slice(0, 4000) })
    if (error) fail(error)
  }

  /* ---------- Imóveis ---------- */
  async listProperties(): Promise<Property[]> {
    const { data, error } = await this.db.from('properties').select(PROPERTY_COLUMNS).eq('tenant_id', this.acc.tenantId).neq('status', 'archived').order('updated_at', { ascending: false })
    if (error) fail(error)
    return (data ?? []).map(toProperty)
  }
  async createProperty(input: PropertyInput, example = false, cover?: string): Promise<Property> {
    const { data, error } = await this.db
      .from('properties')
      .insert({
        ...propertyPayload(input, this.acc.plan === 'pro'),
        slug: slugify(input.title),
        code: example ? EXAMPLE_CODE : null,
        cover_image_url: example && cover ? cover : null,
        tenant_id: this.acc.tenantId,
        broker_id: this.acc.brokerId,
        created_by: this.acc.userId,
      })
      .select(PROPERTY_COLUMNS)
      .single()
    if (error) fail(error)
    return toProperty(data as Row)
  }
  async updateProperty(id: string, input: PropertyInput): Promise<void> {
    const { error } = await this.db.from('properties').update(propertyPayload(input, this.acc.plan === 'pro')).eq('tenant_id', this.acc.tenantId).eq('id', id)
    if (error) fail(error)
  }
  async deleteProperty(id: string): Promise<void> {
    const photos = await this.listPhotos(id)
    const { error } = await this.db.from('properties').delete().eq('tenant_id', this.acc.tenantId).eq('id', id)
    if (error) fail(error)
    const files = photos.flatMap((p) => this.paths(p))
    if (files.length) await this.db.storage.from(BUCKET).remove(files)
  }
  private paths(p: Photo): string[] {
    const prefix = storagePrefix(BUCKET)
    const toPath = (u: string) => (u.startsWith(prefix) ? u.slice(prefix.length) : '')
    return [toPath(p.url), p.thumb !== p.url ? toPath(p.thumb) : ''].filter(Boolean)
  }
  async listPhotos(propertyId: string): Promise<Photo[]> {
    const { data, error } = await this.db
      .from('property_media')
      .select('id, url, storage_path, is_cover, metadata, position')
      .eq('property_id', propertyId)
      .eq('kind', 'photo')
      .order('position')
    if (error) fail(error)
    return (data ?? []).map((m) => {
      const url = (m.url as string) || storageUrl((m.storage_path as string) ?? '')
      const thumb = (m.metadata as { thumb?: string } | null)?.thumb
      return { id: m.id as string, url, thumb: thumb ? storageUrl(thumb) : url, isCover: Boolean(m.is_cover) }
    })
  }
  async addPhoto(propertyId: string, file: File): Promise<void> {
    const existing = await this.listPhotos(propertyId)
    const { full, thumb } = await preparePhoto(file)
    const id = crypto.randomUUID()
    const base = `${this.acc.tenantId}/${propertyId}/${id}`
    const path = `${base}.${extOf(full.blob)}`
    const up = await this.db.storage.from(BUCKET).upload(path, full.blob, { contentType: full.blob.type, cacheControl: '31536000', upsert: false })
    if (up.error) fail(up.error)
    let thumbPath: string | null = null
    if (thumb) {
      const candidate = `${base}-640.${extOf(thumb.blob)}`
      const t = await this.db.storage.from(BUCKET).upload(candidate, thumb.blob, { contentType: thumb.blob.type, cacheControl: '31536000', upsert: false })
      if (!t.error) thumbPath = candidate
    }
    const isCover = existing.length === 0
    const { error } = await this.db.from('property_media').insert({
      id,
      tenant_id: this.acc.tenantId,
      property_id: propertyId,
      kind: 'photo',
      url: storageUrl(path, BUCKET),
      storage_path: path,
      position: existing.length,
      is_cover: isCover,
      metadata: { width: full.width, height: full.height, bytes: full.blob.size, ...(thumbPath ? { thumb: thumbPath } : {}) },
    })
    if (error) {
      await this.db.storage.from(BUCKET).remove(thumbPath ? [path, thumbPath] : [path])
      fail(error)
    }
    if (isCover) await this.saveCover(propertyId, storageUrl(thumbPath ?? path, BUCKET))
  }
  private async saveCover(propertyId: string, url: string | null) {
    const { error } = await this.db.from('properties').update({ cover_image_url: url }).eq('tenant_id', this.acc.tenantId).eq('id', propertyId)
    if (error) fail(error)
  }
  async setCover(propertyId: string, photo: Photo): Promise<void> {
    const reset = await this.db.from('property_media').update({ is_cover: false }).eq('property_id', propertyId).eq('is_cover', true)
    if (reset.error) fail(reset.error)
    const set = await this.db.from('property_media').update({ is_cover: true }).eq('id', photo.id)
    if (set.error) fail(set.error)
    await this.saveCover(propertyId, photo.thumb)
  }
  async deletePhoto(propertyId: string, photo: Photo): Promise<void> {
    const { error } = await this.db.from('property_media').delete().eq('id', photo.id)
    if (error) fail(error)
    const files = this.paths(photo)
    if (files.length) await this.db.storage.from(BUCKET).remove(files)
    if (photo.isCover) {
      const next = (await this.listPhotos(propertyId))[0]
      if (next) await this.setCover(propertyId, next)
      else await this.saveCover(propertyId, null)
    }
  }

  /* ---------- Interesses ---------- */
  async listInterests(): Promise<Interest[]> {
    const { data, error } = await this.db.from('lead_property_interests').select('lead_id, property_id').eq('tenant_id', this.acc.tenantId)
    if (error) fail(error)
    return (data ?? []).map((r) => ({ leadId: r.lead_id as string, propertyId: r.property_id as string }))
  }
  async setInterest(leadId: string, propertyId: string, on: boolean): Promise<void> {
    const t = this.db.from('lead_property_interests')
    const { error } = on
      ? await t.upsert({ tenant_id: this.acc.tenantId, lead_id: leadId, property_id: propertyId }, { onConflict: 'lead_id,property_id', ignoreDuplicates: true })
      : await t.delete().eq('lead_id', leadId).eq('property_id', propertyId)
    if (error) fail(error)
  }

  /* ---------- Scripts ---------- */
  async listScripts(): Promise<Script[]> {
    const read = async () => {
      const { data, error } = await this.db.from('followup_scripts').select('id, stage, title, body, position').eq('tenant_id', this.acc.tenantId).order('position')
      if (error) fail(error)
      return (data ?? []).map((r) => ({ id: r.id as string, stage: r.stage as ScriptStage, title: r.title as string, body: r.body as string, position: Number(r.position) }))
    }
    let rows = await read()
    let seeded = false
    try {
      seeded = localStorage.getItem(seededKey(this.acc.tenantId)) === '1'
    } catch {
      /* navegador sem armazenamento */
    }
    // Pro recebe o pacote de captação e reativação uma vez (também depois do upgrade).
    const proKey = `fc-pro-scripts:${this.acc.tenantId}`
    let proSeeded = true
    try {
      proSeeded = localStorage.getItem(proKey) === '1'
    } catch {
      /* sem armazenamento */
    }
    const needsPro = this.acc.plan === 'pro' && !proSeeded && !rows.some((r) => DEFAULT_SCRIPTS_PRO.some((p) => p.title === r.title))
    if ((!rows.length && !seeded) || needsPro) {
      await this.restoreScripts()
      try {
        if (this.acc.plan === 'pro') localStorage.setItem(proKey, '1')
      } catch {
        /* sem armazenamento */
      }
      rows = await read()
    }
    return rows
  }
  async saveScript(s: Omit<Script, 'id'> & { id?: string }): Promise<void> {
    const row = { stage: s.stage, title: s.title.trim().slice(0, 80), body: s.body.trim().slice(0, 1500), position: s.position }
    const { error } = s.id
      ? await this.db.from('followup_scripts').update(row).eq('tenant_id', this.acc.tenantId).eq('id', s.id)
      : await this.db.from('followup_scripts').insert({ ...row, tenant_id: this.acc.tenantId })
    if (error) fail(error)
  }
  async deleteScript(id: string): Promise<void> {
    const { error } = await this.db.from('followup_scripts').delete().eq('tenant_id', this.acc.tenantId).eq('id', id)
    if (error) fail(error)
  }
  /** Devolve os scripts padrão que faltam (pelo título). Os editados pelo corretor ficam como estão. */
  async restoreScripts(): Promise<void> {
    const { data, error } = await this.db.from('followup_scripts').select('title').eq('tenant_id', this.acc.tenantId)
    if (error) fail(error)
    const have = new Set((data ?? []).map((r) => r.title as string))
    const all = this.acc.plan === 'pro' ? [...DEFAULT_SCRIPTS, ...DEFAULT_SCRIPTS_PRO] : DEFAULT_SCRIPTS
    const missing = all.map((s, i) => ({ ...s, position: i, tenant_id: this.acc.tenantId })).filter((s) => !have.has(s.title))
    if (missing.length) {
      const ins = await this.db.from('followup_scripts').insert(missing)
      if (ins.error) fail(ins.error)
    }
    try {
      localStorage.setItem(seededKey(this.acc.tenantId), '1')
    } catch {
      /* sem armazenamento */
    }
  }

  async outcomeStats(days: number): Promise<{ total: number; answered: number }> {
    const since = new Date(Date.now() - days * 864e5).toISOString()
    const { data, error } = await this.db.from('lead_events').select('detail').eq('tenant_id', this.acc.tenantId).eq('kind', 'contact').gte('created_at', since).limit(5000)
    if (error) fail(error)
    let total = 0
    let answered = 0
    for (const r of data ?? []) {
      const o = (r.detail as { outcome?: string } | null)?.outcome
      if (!o) continue
      total++
      if (o === 'replied' || o === 'visit' || o === 'closed') answered++
    }
    return { total, answered }
  }

  /* ---------- Perfil ---------- */
  async getProfile(): Promise<Profile> {
    const { data, error } = await this.db.from('brokers').select('name, whatsapp, creci, city, photo_url').eq('id', this.acc.brokerId).single()
    if (error) fail(error)
    return { name: data.name, whatsapp: data.whatsapp, creci: data.creci, city: data.city, photo: data.photo_url }
  }
  async saveProfile(p: Profile): Promise<void> {
    const { error } = await this.db
      .from('brokers')
      .update({ name: p.name.trim(), whatsapp: p.whatsapp, creci: p.creci?.trim() || null, city: p.city?.trim() || null, photo_url: p.photo })
      .eq('id', this.acc.brokerId)
    if (error) fail(error)
  }
  async uploadProfilePhoto(file: File): Promise<string> {
    const img = await prepareAvatar(file)
    const path = `${this.acc.tenantId}/perfil/${crypto.randomUUID()}.${extOf(img.blob)}`
    const up = await this.db.storage.from('tenant-assets').upload(path, img.blob, { contentType: img.blob.type, cacheControl: '31536000', upsert: false })
    if (up.error) fail(up.error)
    return storageUrl(path, 'tenant-assets')
  }

  async getSite(): Promise<SiteSettings> {
    const { data, error } = await this.db.from('brokers').select('profile_slug, public_profile, headline, bio').eq('id', this.acc.brokerId).single()
    if (error) fail(error)
    return { slug: data.profile_slug, published: Boolean(data.public_profile), headline: data.headline, bio: data.bio }
  }
  async saveSite(site: SiteSettings): Promise<void> {
    const slug = site.slug?.trim().toLowerCase() || null
    if (slug && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) throw new AppError('O endereço só pode ter letras sem acento, números e hífen.')
    const { error } = await this.db
      .from('brokers')
      .update({ profile_slug: slug, public_profile: site.published && Boolean(slug), headline: site.headline?.trim() || null, bio: site.bio?.trim() || null })
      .eq('id', this.acc.brokerId)
    if (error) {
      if (/duplicate|unique/i.test(error.message)) throw new AppError('Esse endereço já está em uso. Escolha outro.')
      if (/check constraint|reserved/i.test(error.message)) throw new AppError('Esse endereço não pode ser usado. Use de 3 a 48 letras, números ou hífen.')
      if (/public_site/.test(error.message)) throw new AppError('O site faz parte do plano Pro.')
      fail(error)
    }
  }
  async claimUpgrade(): Promise<{ ok: boolean; message?: string }> {
    const { data, error } = await this.db.rpc('followup_claim_upgrade')
    if (error) fail(error)
    const r = data as { ok: boolean; error?: string }
    if (r.ok) return { ok: true }
    return {
      ok: false,
      message:
        r.error === 'no_purchase'
          ? 'Ainda não encontramos o pagamento do upgrade neste e-mail. No Pix leva alguns segundos; se pagou com outro e-mail, fale com o suporte.'
          : 'Não foi possível fazer o upgrade agora. Fale com o suporte.',
    }
  }

  async removeExamples(): Promise<void> {
    const leads = await this.db.from('leads').delete().eq('tenant_id', this.acc.tenantId).contains('tags', [EXAMPLE_TAG])
    if (leads.error) fail(leads.error)
    const props = await this.db.from('properties').select('id').eq('tenant_id', this.acc.tenantId).eq('code', EXAMPLE_CODE)
    if (props.error) fail(props.error)
    for (const p of props.data ?? []) await this.deleteProperty(p.id as string)
  }
}

/** Conta do usuário logado neste app (dono de uma conta do Follow-up ou de outro plano de corretor). */
export async function loadAccount(): Promise<{ account: Account | null; plan: string | null; suspended?: boolean }> {
  const db = requireSupabase()
  const { data: auth } = await db.auth.getUser()
  const user = auth.user
  if (!user) throw new AppError('Sua sessão expirou. Entre de novo.')
  const { data: member, error } = await db.from('tenant_members').select('tenant_id, tenants(plan_code, status)').eq('user_id', user.id).limit(1).maybeSingle()
  if (error) fail(error)
  if (!member) return { account: null, plan: null }
  const tenant = member.tenants as unknown as { plan_code: string; status: string } | null
  const { data: broker, error: bErr } = await db.from('brokers').select('id').eq('tenant_id', member.tenant_id).eq('user_id', user.id).limit(1).maybeSingle()
  if (bErr) fail(bErr)
  if (!broker) return { account: null, plan: tenant?.plan_code ?? null }
  if (tenant?.status === 'suspended') return { account: null, plan: tenant.plan_code, suspended: true }
  return {
    account: {
      tenantId: member.tenant_id as string,
      brokerId: broker.id as string,
      userId: user.id,
      email: user.email ?? '',
      plan: tenant?.plan_code === 'followup_corretor' ? 'essencial' : 'pro',
    },
    plan: tenant?.plan_code ?? null,
  }
}

export type CreateResult = { ok: true } | { ok: false; message: string }
const CREATE_ERRORS: Record<string, string> = {
  invalid_code: 'Código de acesso não confere ou já foi usado. Confira e tente de novo.',
  phone_mismatch: 'O WhatsApp não confere com o da compra. Use o mesmo número que você colocou no pagamento, ou fale com o suporte.',
  no_order: 'Não achamos compra aprovada com esse número de pedido e esse e-mail. Confira os dois no e-mail de confirmação da Cakto.',
  no_purchase: 'Ainda não encontramos compra aprovada para este e-mail. Use o mesmo e-mail do checkout. No Pix, a confirmação leva alguns segundos: espere um pouco e toque de novo.',
  too_many_attempts: 'Muitas tentativas seguidas. Espere uma hora ou fale com o suporte.',
  already_has_account: 'Este e-mail já tem uma conta. Entre com ele.',
  invalid_name: 'Informe seu nome (pelo menos 2 letras).',
  invalid_whatsapp: 'Confira o WhatsApp: DDD e número, só números.',
  invalid_city: 'Confira a cidade.',
}
export async function createFollowupAccount(
  code: string | null,
  name: string,
  whatsapp: string | null,
  city: string | null,
  purchaseEmail: string | null = null,
): Promise<CreateResult> {
  const { data, error } = await requireSupabase().rpc('create_followup_account', {
    p_code: code || null,
    p_name: name,
    p_whatsapp: whatsapp,
    p_city: city,
    p_purchase_email: purchaseEmail || null,
  })
  if (error) fail(error)
  const r = data as { ok: boolean; error?: string }
  if (r.ok) return { ok: true }
  return { ok: false, message: CREATE_ERRORS[r.error ?? ''] ?? 'Não deu certo agora. Tente de novo.' }
}
