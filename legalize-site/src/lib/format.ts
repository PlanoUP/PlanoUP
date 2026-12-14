/** Formatação e textos sem dependência do navegador (testados com node --test). */

export function brl(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value) || value <= 0) return 'Preço sob consulta'
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '')
}

/** Celular/telefone brasileiro com DDD: 10 ou 11 dígitos (aceita 55 na frente). */
export function isValidPhone(value: string): boolean {
  const d = onlyDigits(value).replace(/^55(?=\d{10,11}$)/, '')
  return /^\d{10,11}$/.test(d)
}

/** Máscara enquanto a pessoa digita: (84) 99999-9999. */
export function maskPhone(value: string): string {
  const d = onlyDigits(value).slice(0, 11)
  if (d.length <= 2) return d.length ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

export function whatsappUrl(number: string, text: string): string {
  return `https://wa.me/${onlyDigits(number)}?text=${encodeURIComponent(text)}`
}

/** "Casa" / "3 quartos" / "120 m²": só o que foi preenchido. */
export function propertyFacts(p: { bedrooms?: number | null; bathrooms?: number | null; parking?: number | null; built_area?: number | null }): string[] {
  const out: string[] = []
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
  if (p.bedrooms) out.push(plural(p.bedrooms, 'quarto', 'quartos'))
  if (p.bathrooms) out.push(plural(p.bathrooms, 'banheiro', 'banheiros'))
  if (p.parking) out.push(plural(p.parking, 'vaga', 'vagas'))
  if (p.built_area) out.push(`${Number(p.built_area).toLocaleString('pt-BR')} m²`)
  return out
}

export const TYPE_LABELS: Record<string, string> = {
  casa: 'Casa',
  'casa-condominio': 'Casa em condomínio',
  apartamento: 'Apartamento',
  cobertura: 'Cobertura',
  terreno: 'Terreno',
  'sala-comercial': 'Sala comercial',
  loja: 'Loja',
  galpao: 'Galpão',
  rural: 'Imóvel rural',
}

export const PURPOSE_LABELS: Record<string, string> = { venda: 'Venda', aluguel: 'Aluguel', temporada: 'Temporada' }

/** Converte "250.000,00" ou "250000" em número; vazio vira null. */
export function parseMoney(value: string): number | null {
  const clean = value.replace(/[^\d,]/g, '').replace(',', '.')
  if (!clean) return null
  const n = Number(clean)
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null
}
