import type { Session } from '@supabase/supabase-js'
import { SITE } from '../config'
import { requireSupabase, storageUrl } from './supabase'

/**
 * Área do gerente: o mesmo login da Impulsigo. Grava nas mesmas tabelas do painel (properties e
 * property_media), então o imóvel cadastrado aqui aparece no painel e vice-versa. As permissões são
 * do banco: só quem é da conta da Legalize consegue gravar.
 */

const BUCKET = 'property-media'

export interface Account {
  tenantId: string
  brokerId: string | null
  role: string
}

export interface ManagerProperty {
  id: string
  slug: string
  title: string
  type: string
  purpose: string
  status: 'draft' | 'published' | 'sold' | 'rented' | 'archived'
  price: number | null
  neighborhood: string | null
  city: string | null
  state: string | null
  bedrooms: number
  suites: number
  bathrooms: number
  parking: number
  built_area: number | null
  description: string | null
  cover_image_url: string | null
  updated_at: string
}

export type PropertyDraft = Omit<ManagerProperty, 'id' | 'slug' | 'cover_image_url' | 'updated_at'>

export const EMPTY_DRAFT: PropertyDraft = {
  title: '',
  type: 'casa',
  purpose: 'venda',
  status: 'draft',
  price: null,
  neighborhood: '',
  city: SITE.fallback.city,
  state: SITE.fallback.state,
  bedrooms: 0,
  suites: 0,
  bathrooms: 0,
  parking: 0,
  built_area: null,
  description: '',
}

export interface ManagerPhoto {
  id: string
  url: string
  storagePath: string | null
  thumbPath: string | null
  position: number
  isCover: boolean
}

/** Erros do banco em português simples. */
function friendly(error: { code?: string; message?: string }): string {
  const msg = error.message ?? ''
  if (error.code === '42501' || /row-level security|permission/i.test(msg)) return 'Sua conta não tem permissão para esta ação.'
  if (/limit|limite/i.test(msg)) return 'Você chegou ao limite do seu plano para este item.'
  if (/fetch|network/i.test(msg)) return 'Sem conexão. Confira a internet e tente de novo.'
  return 'Não foi possível salvar agora. Tente de novo.'
}

class ManagerError extends Error {}
const fail = (error: { code?: string; message?: string }): never => {
  throw new ManagerError(friendly(error))
}

export async function getSession(): Promise<Session | null> {
  const { data } = await requireSupabase().auth.getSession()
  return data.session
}

export function onAuthChange(cb: (session: Session | null) => void): () => void {
  const { data } = requireSupabase().auth.onAuthStateChange((_e, s) => cb(s))
  return () => data.subscription.unsubscribe()
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await requireSupabase().auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new ManagerError(/invalid/i.test(error.message) ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar agora. Tente de novo.')
}

export async function signOut(): Promise<void> {
  await requireSupabase().auth.signOut()
}

/** A conta da Legalize do usuário logado (ou null se ele não faz parte dela). */
export async function loadAccount(userId: string): Promise<Account | null> {
  const supabase = requireSupabase()
  const { data: broker } = await supabase.from('brokers').select('id, tenant_id').eq('profile_slug', SITE.brokerSlug).maybeSingle()
  if (!broker) return null
  const { data: member } = await supabase
    .from('tenant_members')
    .select('tenant_id, role')
    .eq('tenant_id', broker.tenant_id)
    .eq('user_id', userId)
    .maybeSingle()
  if (!member) return null
  return { tenantId: member.tenant_id as string, brokerId: broker.id as string, role: member.role as string }
}

const COLUMNS =
  'id, slug, title, type, purpose, status, price, neighborhood, city, state, bedrooms, suites, bathrooms, parking, built_area, description, cover_image_url, updated_at'

const toNum = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))

function row(r: Record<string, unknown>): ManagerProperty {
  return {
    ...(r as unknown as ManagerProperty),
    price: toNum(r.price),
    built_area: toNum(r.built_area),
    bedrooms: Number(r.bedrooms ?? 0),
    suites: Number(r.suites ?? 0),
    bathrooms: Number(r.bathrooms ?? 0),
    parking: Number(r.parking ?? 0),
  }
}

export async function listProperties(account: Account): Promise<ManagerProperty[]> {
  const { data, error } = await requireSupabase()
    .from('properties')
    .select(COLUMNS)
    .eq('tenant_id', account.tenantId)
    .order('updated_at', { ascending: false })
  if (error) fail(error)
  return (data ?? []).map((r) => row(r as Record<string, unknown>))
}

export async function getProperty(account: Account, id: string): Promise<ManagerProperty | null> {
  const { data, error } = await requireSupabase().from('properties').select(COLUMNS).eq('tenant_id', account.tenantId).eq('id', id).maybeSingle()
  if (error) fail(error)
  return data ? row(data as Record<string, unknown>) : null
}

function payload(d: PropertyDraft) {
  return {
    title: d.title.trim(),
    type: d.type,
    purpose: d.purpose,
    status: d.status,
    price: d.price,
    neighborhood: d.neighborhood?.trim() || null,
    city: d.city?.trim() || null,
    state: d.state?.trim().toUpperCase().slice(0, 2) || null,
    bedrooms: d.bedrooms,
    suites: d.suites,
    bathrooms: d.bathrooms,
    parking: d.parking,
    built_area: d.built_area,
    description: d.description?.trim() || null,
    hide_exact_address: true,
  }
}

export async function createProperty(account: Account, userId: string, d: PropertyDraft): Promise<string> {
  const { data, error } = await requireSupabase()
    .from('properties')
    .insert({ ...payload(d), tenant_id: account.tenantId, broker_id: account.brokerId, created_by: userId })
    .select('id')
    .single()
  if (error) fail(error)
  return data!.id as string
}

export async function updateProperty(account: Account, id: string, d: PropertyDraft): Promise<void> {
  const { data, error } = await requireSupabase().from('properties').update(payload(d)).eq('tenant_id', account.tenantId).eq('id', id).select('id')
  if (error) fail(error)
  if (!data?.length) throw new ManagerError('Sua conta não tem permissão para editar este imóvel.')
}

export async function setStatus(account: Account, id: string, status: ManagerProperty['status']): Promise<void> {
  const { data, error } = await requireSupabase().from('properties').update({ status }).eq('tenant_id', account.tenantId).eq('id', id).select('id')
  if (error) fail(error)
  if (!data?.length) throw new ManagerError('Sua conta não tem permissão para alterar este imóvel.')
}

/* ---------------- Fotos ---------------- */

export async function listPhotos(propertyId: string): Promise<ManagerPhoto[]> {
  const { data, error } = await requireSupabase()
    .from('property_media')
    .select('id, url, storage_path, position, is_cover, metadata, kind')
    .eq('property_id', propertyId)
    .eq('kind', 'photo')
    .order('position')
  if (error) fail(error)
  return (data ?? []).map((m) => ({
    id: m.id as string,
    url: (m.url as string) || storageUrl((m.storage_path as string) ?? ''),
    storagePath: (m.storage_path as string) ?? null,
    thumbPath: ((m.metadata as { thumb?: string } | null)?.thumb as string) ?? null,
    position: Number(m.position ?? 0),
    isCover: Boolean(m.is_cover),
  }))
}

const MAX_SIDE = 1920
const THUMB_SIDE = 640
const TARGET_BYTES = 300 * 1024

async function decode(file: File): Promise<ImageBitmap> {
  if (file.size > 25 * 1024 * 1024) throw new ManagerError(`"${file.name}" passa de 25 MB. Envie uma foto menor.`)
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new ManagerError(`Não foi possível ler "${file.name}". Envie em JPG, PNG ou WebP.`)
  }
}

async function render(bitmap: ImageBitmap, maxSide: number, qualities: number[], target: number | null) {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const encode = (type: string, q: number) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, q))
  let blob: Blob | null = null
  for (const q of qualities) {
    const webp = await encode('image/webp', q)
    blob = webp && webp.type === 'image/webp' ? webp : await encode('image/jpeg', Math.min(0.85, q + 0.03))
    if (!blob || target === null || blob.size <= target) break
  }
  if (!blob) throw new ManagerError('Não foi possível processar a foto.')
  return { blob, width: canvas.width, height: canvas.height }
}

/** Reduz no próprio celular (até 1920 px, ~300 KB) e cria a miniatura dos cards (640 px), como no painel. */
export async function uploadPhoto(account: Account, propertyId: string, file: File, position: number, isCover: boolean): Promise<void> {
  const supabase = requireSupabase()
  const bitmap = await decode(file)
  let full, thumb
  try {
    full = await render(bitmap, MAX_SIDE, [0.82, 0.78, 0.74, 0.7], TARGET_BYTES)
    thumb = Math.max(bitmap.width, bitmap.height) > THUMB_SIDE * 1.5 ? await render(bitmap, THUMB_SIDE, [0.78], null).catch(() => null) : null
  } finally {
    bitmap.close()
  }
  const id = crypto.randomUUID()
  const ext = (b: Blob) => (b.type === 'image/webp' ? 'webp' : 'jpg')
  const path = `${account.tenantId}/${propertyId}/${id}.${ext(full.blob)}`
  const up = await supabase.storage.from(BUCKET).upload(path, full.blob, { contentType: full.blob.type, cacheControl: '31536000', upsert: false })
  if (up.error) fail(up.error)
  let thumbPath: string | null = null
  if (thumb) {
    const candidate = `${account.tenantId}/${propertyId}/${id}-${THUMB_SIDE}.${ext(thumb.blob)}`
    const t = await supabase.storage.from(BUCKET).upload(candidate, thumb.blob, { contentType: thumb.blob.type, cacheControl: '31536000', upsert: false })
    if (!t.error) thumbPath = candidate
  }
  const { error } = await supabase.from('property_media').insert({
    id,
    tenant_id: account.tenantId,
    property_id: propertyId,
    kind: 'photo',
    url: storageUrl(path, BUCKET),
    storage_path: path,
    alt: null,
    position,
    is_cover: isCover,
    metadata: { width: full.width, height: full.height, bytes: full.blob.size, ...(thumbPath ? { thumb: thumbPath } : {}) },
  })
  if (error) {
    await supabase.storage.from(BUCKET).remove(thumbPath ? [path, thumbPath] : [path])
    fail(error)
  }
  if (isCover) await saveCover(account, propertyId, storageUrl(path, BUCKET))
}

async function saveCover(account: Account, propertyId: string, url: string | null): Promise<void> {
  const { error } = await requireSupabase().from('properties').update({ cover_image_url: url }).eq('tenant_id', account.tenantId).eq('id', propertyId)
  if (error) fail(error)
}

export async function setCover(account: Account, propertyId: string, photo: ManagerPhoto): Promise<void> {
  const supabase = requireSupabase()
  const reset = await supabase.from('property_media').update({ is_cover: false }).eq('property_id', propertyId).eq('is_cover', true)
  if (reset.error) fail(reset.error)
  const set = await supabase.from('property_media').update({ is_cover: true }).eq('id', photo.id)
  if (set.error) fail(set.error)
  await saveCover(account, propertyId, photo.url)
}

export async function deletePhoto(account: Account, propertyId: string, photo: ManagerPhoto, remaining: ManagerPhoto[]): Promise<void> {
  const supabase = requireSupabase()
  const { error } = await supabase.from('property_media').delete().eq('id', photo.id)
  if (error) fail(error)
  const files = [photo.storagePath, photo.thumbPath].filter((p): p is string => Boolean(p))
  if (files.length) await supabase.storage.from(BUCKET).remove(files)
  if (photo.isCover) {
    const next = remaining.find((p) => p.id !== photo.id)
    if (next) await setCover(account, propertyId, next)
    else await saveCover(account, propertyId, null)
  }
}
