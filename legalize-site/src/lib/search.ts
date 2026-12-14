/** Busca da abertura: cidade, bairro e faixa de preço sobre os imóveis publicados (sem dependência do navegador). */

export interface PriceRange {
  id: string
  label: string
  min: number | null
  max: number | null
}

export const PRICE_RANGES: PriceRange[] = [
  { id: '', label: 'Qualquer valor', min: null, max: null },
  { id: 'ate-150', label: 'Até R$ 150 mil', min: null, max: 150_000 },
  { id: '150-250', label: 'R$ 150 mil a R$ 250 mil', min: 150_000, max: 250_000 },
  { id: '250-400', label: 'R$ 250 mil a R$ 400 mil', min: 250_000, max: 400_000 },
  { id: 'acima-400', label: 'Acima de R$ 400 mil', min: 400_000, max: null },
]

export interface SearchQuery {
  cidade: string
  bairro: string
  preco: string
}

/** Compara sem acento e sem maiúscula: "sao goncalo" encontra "São Gonçalo do Amarante". */
export function normalize(value: string | null | undefined): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function slugCity(city: string): string {
  return normalize(city).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function readQuery(params: URLSearchParams): SearchQuery {
  return { cidade: params.get('cidade') ?? '', bairro: params.get('bairro') ?? '', preco: params.get('preco') ?? '' }
}

export function toParams(q: SearchQuery): string {
  const p = new URLSearchParams()
  if (q.cidade) p.set('cidade', q.cidade)
  if (q.bairro.trim()) p.set('bairro', q.bairro.trim())
  if (q.preco) p.set('preco', q.preco)
  const s = p.toString()
  return s ? `?${s}` : ''
}

interface Searchable {
  city: string | null
  neighborhood: string | null
  price: number | null
}

export function matches(p: Searchable, q: SearchQuery): boolean {
  if (q.cidade && slugCity(p.city ?? '') !== slugCity(q.cidade)) return false
  if (q.bairro.trim() && !normalize(p.neighborhood).includes(normalize(q.bairro))) return false
  const range = PRICE_RANGES.find((r) => r.id === q.preco)
  if (range && (range.min !== null || range.max !== null)) {
    // Sem preço informado ("sob consulta") aparece em qualquer faixa: a pessoa pergunta pelo WhatsApp.
    if (p.price !== null) {
      if (range.min !== null && p.price < range.min) return false
      if (range.max !== null && p.price > range.max) return false
    }
  }
  return true
}

/** Frase do que a pessoa buscou, para o pedido de atendimento quando não há imóvel. */
export function describeQuery(q: SearchQuery, cityLabel?: string): string {
  const parts: string[] = []
  if (q.bairro.trim()) parts.push(`no bairro ${q.bairro.trim()}`)
  if (q.cidade) parts.push(`em ${cityLabel ?? q.cidade}`)
  const range = PRICE_RANGES.find((r) => r.id === q.preco)
  if (range?.id) parts.push(`na faixa ${range.label.charAt(0).toLowerCase()}${range.label.slice(1)}`)
  return parts.length ? `Procuro um imóvel ${parts.join(', ')}.` : 'Procuro um imóvel.'
}
