import { storagePublicUrl } from '@/lib/images'
import { requireSupabase } from '@/lib/supabase'
import { PanelError, friendlyDbError } from './propertiesApi'

/** Fotos do imóvel: arquivo no Storage (`<tenant>/<imóvel>/<id>.webp`) + linha em property_media. */

const BUCKET = 'property-media'
/** Lado maior da foto enviada: nítida em tela cheia (1920 px), leve no celular. */
const MAX_SIDE = 1920
/** Peso-alvo por foto. A qualidade só cai (até 0,70) se a foto passar disso: sem compressão excessiva. */
const TARGET_BYTES = 300 * 1024
const QUALITY_STEPS = [0.82, 0.78, 0.74, 0.7]
/** Versão reduzida para os cards do catálogo (cerca de 1/4 do peso da foto inteira). */
const THUMB_SIDE = 640
const THUMB_QUALITY = 0.78
const MAX_INPUT_BYTES = 25 * 1024 * 1024

export interface PanelPhoto {
  id: string
  url: string
  storagePath: string | null
  alt: string | null
  position: number
  isCover: boolean
  /** Miniatura dos cards (fotos enviadas a partir da versão com limites por plano). */
  thumbPath: string | null
}

function fail(error: { code?: string; message?: string }): never {
  throw new PanelError(friendlyDbError(error))
}

export async function listPhotos(propertyId: string): Promise<PanelPhoto[]> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase
    .from('property_media')
    .select('id, url, storage_path, alt, position, is_cover, metadata')
    .eq('property_id', propertyId)
    .eq('kind', 'photo')
    .order('position')
  if (error) fail(error)
  return (data ?? []).map((m) => ({
    id: m.id as string,
    url: (m.url as string | null) || storagePublicUrl((m.storage_path as string | null) ?? ''),
    storagePath: (m.storage_path as string | null) ?? null,
    alt: (m.alt as string | null) ?? null,
    position: m.position as number,
    isCover: Boolean(m.is_cover),
    thumbPath: ((m.metadata as { thumb?: unknown } | null)?.thumb as string | undefined) ?? null,
  }))
}

async function decode(file: File): Promise<ImageBitmap> {
  if (!file.type.startsWith('image/')) throw new PanelError(`"${file.name}" não é uma imagem.`)
  if (file.size > MAX_INPUT_BYTES) throw new PanelError(`"${file.name}" é muito grande (máx. 25 MB).`)
  try {
    // Corrige a orientação da câmera (EXIF) antes de reduzir.
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new PanelError(`Não foi possível ler "${file.name}". Envie em JPG, PNG ou WebP.`)
  }
}

/** Redimensiona proporcionalmente e codifica em WebP (JPEG onde o navegador não gera WebP). */
async function render(bitmap: ImageBitmap, maxSide: number, qualities: number[], target: number | null, name: string) {
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const encode = (type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))
  let blob: Blob | null = null
  for (const q of qualities) {
    const webp = await encode('image/webp', q)
    blob = webp && webp.type === 'image/webp' ? webp : await encode('image/jpeg', Math.min(0.85, q + 0.03))
    if (!blob || target === null || blob.size <= target) break
  }
  if (!blob) throw new PanelError(`Não foi possível processar "${name}".`)
  return { blob, width: canvas.width, height: canvas.height }
}

/** Reduz e converte a foto no navegador (perfil, capa e fotos de imóvel). */
export async function prepareImage(file: File): Promise<Blob> {
  const bitmap = await decode(file)
  try {
    return (await render(bitmap, MAX_SIDE, QUALITY_STEPS, TARGET_BYTES, file.name)).blob
  } finally {
    bitmap.close()
  }
}

/** Foto de imóvel: versão inteira (até 1920 px, ~150–300 KB) e versão para os cards (640 px). */
export async function preparePhoto(file: File) {
  const bitmap = await decode(file)
  try {
    const full = await render(bitmap, MAX_SIDE, QUALITY_STEPS, TARGET_BYTES, file.name)
    const thumb = Math.max(bitmap.width, bitmap.height) > THUMB_SIDE * 1.5
      ? await render(bitmap, THUMB_SIDE, [THUMB_QUALITY], null, file.name).catch(() => null)
      : null
    return { full, thumb }
  } finally {
    bitmap.close()
  }
}

export async function uploadPhoto(
  tenantId: string,
  propertyId: string,
  file: File,
  opts: { position: number; isCover: boolean; alt: string },
): Promise<void> {
  const { full, thumb } = await preparePhoto(file)
  const supabase = await requireSupabase()
  const id = crypto.randomUUID()
  const ext = (b: Blob) => (b.type === 'image/webp' ? 'webp' : 'jpg')
  const path = `${tenantId}/${propertyId}/${id}.${ext(full.blob)}`
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, full.blob, { contentType: full.blob.type, cacheControl: '31536000', upsert: false })
  if (uploadError) fail(uploadError)
  // A miniatura é um extra: se falhar, o site usa a foto inteira.
  let thumbPath: string | null = null
  if (thumb) {
    const candidate = `${tenantId}/${propertyId}/${id}-${THUMB_SIDE}.${ext(thumb.blob)}`
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(candidate, thumb.blob, { contentType: thumb.blob.type, cacheControl: '31536000', upsert: false })
    if (!error) thumbPath = candidate
  }
  const { error } = await supabase.from('property_media').insert({
    id,
    tenant_id: tenantId,
    property_id: propertyId,
    kind: 'photo',
    url: storagePublicUrl(path, BUCKET),
    storage_path: path,
    alt: opts.alt,
    position: opts.position,
    is_cover: opts.isCover,
    metadata: { width: full.width, height: full.height, bytes: full.blob.size, ...(thumbPath ? { thumb: thumbPath } : {}) },
  })
  if (error) {
    await supabase.storage.from(BUCKET).remove(thumbPath ? [path, thumbPath] : [path])
    fail(error)
  }
}

export async function deletePhoto(photo: PanelPhoto): Promise<void> {
  const supabase = await requireSupabase()
  const { error } = await supabase.from('property_media').delete().eq('id', photo.id)
  if (error) fail(error)
  const files = [photo.storagePath, photo.thumbPath].filter((p): p is string => Boolean(p))
  if (files.length) await supabase.storage.from(BUCKET).remove(files)
}

/** Grava a nova ordem (posição = índice na lista). */
export async function reorderPhotos(photos: PanelPhoto[]): Promise<void> {
  const supabase = await requireSupabase()
  const changed = photos.map((p, i) => ({ p, i })).filter(({ p, i }) => p.position !== i)
  const results = await Promise.all(
    changed.map(({ p, i }) => supabase.from('property_media').update({ position: i }).eq('id', p.id)),
  )
  const failed = results.find((r) => r.error)
  if (failed?.error) fail(failed.error)
}

/**
 * Define a capa (uma por imóvel) e espelha a URL em `properties.cover_image_url`,
 * que é a imagem dos cards do site.
 */
export async function setCover(tenantId: string, propertyId: string, photo: PanelPhoto | null): Promise<void> {
  const supabase = await requireSupabase()
  const { error: clearError } = await supabase
    .from('property_media')
    .update({ is_cover: false })
    .eq('property_id', propertyId)
    .eq('is_cover', true)
  if (clearError) fail(clearError)
  if (photo) {
    const { error } = await supabase.from('property_media').update({ is_cover: true }).eq('id', photo.id)
    if (error) fail(error)
  }
  const { error } = await supabase
    .from('properties')
    .update({ cover_image_url: photo?.url ?? null })
    .eq('tenant_id', tenantId)
    .eq('id', propertyId)
  if (error) fail(error)
}

// ---------------------------------------------------------------------------
// Vídeos (planos Pro e 360°): só o link do YouTube/Vimeo. O banco valida plano, quantidade e endereço.
// ---------------------------------------------------------------------------
export interface PanelVideo {
  id: string
  url: string
  position: number
}

export async function listVideos(propertyId: string): Promise<PanelVideo[]> {
  const supabase = await requireSupabase()
  const { data, error } = await supabase
    .from('property_media')
    .select('id, url, position')
    .eq('property_id', propertyId)
    .eq('kind', 'video')
    .order('position')
  if (error) fail(error)
  return (data ?? []).map((m) => ({ id: m.id as string, url: (m.url as string | null) ?? '', position: m.position as number }))
}

export async function addVideo(tenantId: string, propertyId: string, url: string, position: number): Promise<void> {
  const supabase = await requireSupabase()
  const { error } = await supabase.from('property_media').insert({
    tenant_id: tenantId,
    property_id: propertyId,
    kind: 'video',
    url,
    position,
    is_cover: false,
  })
  if (error) fail(error)
}

export async function deleteVideo(video: PanelVideo): Promise<void> {
  const supabase = await requireSupabase()
  const { error } = await supabase.from('property_media').delete().eq('id', video.id)
  if (error) fail(error)
}
