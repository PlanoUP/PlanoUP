/**
 * Baixa, na hora do build, fotos reais e de licença livre das cidades atendidas (Wikimedia Commons),
 * já com autor e licença para o crédito. Nunca derruba o build: se algo falhar, o site usa fundo escuro.
 * Saída: public/regioes/<id>-<largura>.jpg e public/regioes/creditos.json (fora do Git).
 */
import { mkdir, writeFile } from 'node:fs/promises'

const OUT = new URL('../public/regioes/', import.meta.url)
const UA = 'LegalizeSiteBuild/1.0 (https://legalize-imoveis.vercel.app)'
const WIDTHS = [960, 1920]

/** id → arquivo no Commons. A ordem das primeiras define a sequência da abertura. */
export const PHOTOS = [
  { id: 'extremoz', city: 'Extremoz', place: 'Dunas de Genipabu, Extremoz', file: 'Passeio de Buggy no Parque das Dunas de Genipabu, RN - 2.jpg' },
  { id: 'extremoz-praia', city: 'Extremoz', place: 'Praia de Genipabu, Extremoz', file: 'Dunas de Genipabu 3.jpg' },
  { id: 'sao-goncalo', city: 'São Gonçalo do Amarante', place: 'Igreja de São Gonçalo, São Gonçalo do Amarante', file: 'Igreja de São Gonçalo - S.G.Amarante RN 01.jpg' },
  { id: 'parnamirim', city: 'Parnamirim', place: 'Cajueiro de Pirangi, Parnamirim', file: 'Macro cajueiro de Pirangi.JPG' },
  { id: 'macaiba', city: 'Macaíba', place: 'Avenida Jundiaí, Macaíba', file: 'Avenida Jundiaí - Macaíba, RN.JPG' },
]

const strip = (html) => String(html ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

async function get(url, timeoutMs = 20000) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: ctrl.signal })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res
  } finally {
    clearTimeout(t)
  }
}

async function info(file, width) {
  const api = new URL('https://commons.wikimedia.org/w/api.php')
  api.search = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: String(width),
    titles: `File:${file}`,
  }).toString()
  const data = await (await get(api)).json()
  const ii = data?.query?.pages?.[0]?.imageinfo?.[0]
  if (!ii) throw new Error('arquivo não encontrado')
  const m = ii.extmetadata ?? {}
  return {
    thumb: ii.thumburl ?? ii.url,
    page: ii.descriptionurl,
    author: strip(m.Artist?.value) || 'Autor no Wikimedia Commons',
    license: strip(m.LicenseShortName?.value) || 'licença livre',
    licenseUrl: m.LicenseUrl?.value ?? null,
  }
}

async function main() {
  await mkdir(OUT, { recursive: true })
  const credits = []
  for (const p of PHOTOS) {
    try {
      let meta = null
      for (const w of WIDTHS) {
        const i = await info(p.file, w)
        meta ??= i
        const bytes = Buffer.from(await (await get(i.thumb, 40000)).arrayBuffer())
        if (bytes.length < 10_000) throw new Error('imagem vazia')
        await writeFile(new URL(`${p.id}-${w}.jpg`, OUT), bytes)
      }
      credits.push({ id: p.id, city: p.city, place: p.place, author: meta.author, license: meta.license, licenseUrl: meta.licenseUrl, page: meta.page })
      console.log(`foto ok: ${p.id} (${meta.author}, ${meta.license})`)
    } catch (err) {
      console.warn(`foto indisponível: ${p.id} (${err instanceof Error ? err.message : err})`)
    }
  }
  await writeFile(new URL('creditos.json', OUT), JSON.stringify(credits, null, 2))
  console.log(`fotos das regiões: ${credits.length}/${PHOTOS.length}`)
}

main().catch((err) => console.warn('fotos das regiões: pulado', err))
