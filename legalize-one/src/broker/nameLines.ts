/** "Juliana Silva" → ["Juliana", "Silva"]; nomes longos ficam com o último sobrenome na 2ª linha. */
export function nameLines(name: string): [string, string] {
  const parts = name.trim().split(/\s+/)
  if (parts.length < 2) return [name, '']
  return [parts.slice(0, -1).join(' '), parts[parts.length - 1]]
}
