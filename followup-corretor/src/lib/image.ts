import { AppError } from './supabase.ts'

async function decode(file: File): Promise<ImageBitmap> {
  if (file.size > 25 * 1024 * 1024) throw new AppError(`"${file.name}" passa de 25 MB. Envie uma foto menor.`)
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new AppError(`Não foi possível ler "${file.name}". Envie em JPG, PNG ou WebP.`)
  }
}

export interface Rendered {
  blob: Blob
  width: number
  height: number
}

async function render(bitmap: ImageBitmap, maxSide: number, qualities: number[], target: number | null, square = false): Promise<Rendered> {
  const side = Math.min(bitmap.width, bitmap.height)
  const sw = square ? side : bitmap.width
  const sh = square ? side : bitmap.height
  const scale = Math.min(1, maxSide / Math.max(sw, sh))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(sw * scale)
  canvas.height = Math.round(sh * scale)
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height)
  const encode = (type: string, q: number) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, q))
  let blob: Blob | null = null
  for (const q of qualities) {
    const webp = await encode('image/webp', q)
    blob = webp && webp.type === 'image/webp' ? webp : await encode('image/jpeg', Math.min(0.85, q + 0.03))
    if (!blob || target === null || blob.size <= target) break
  }
  if (!blob) throw new AppError('Não foi possível processar a foto.')
  return { blob, width: canvas.width, height: canvas.height }
}

/** Foto de imóvel: até 1920 px (~300 KB) e miniatura de 640 px, reduzidas no próprio celular. */
export async function preparePhoto(file: File): Promise<{ full: Rendered; thumb: Rendered | null }> {
  const bitmap = await decode(file)
  try {
    const full = await render(bitmap, 1920, [0.82, 0.78, 0.74, 0.7], 300 * 1024)
    const thumb = Math.max(bitmap.width, bitmap.height) > 960 ? await render(bitmap, 640, [0.78], null).catch(() => null) : null
    return { full, thumb }
  } finally {
    bitmap.close()
  }
}

/** Foto de perfil: quadrada, 480 px. */
export async function prepareAvatar(file: File): Promise<Rendered> {
  const bitmap = await decode(file)
  try {
    return await render(bitmap, 480, [0.82], null, true)
  } finally {
    bitmap.close()
  }
}

export const extOf = (b: Blob) => (b.type === 'image/webp' ? 'webp' : 'jpg')
