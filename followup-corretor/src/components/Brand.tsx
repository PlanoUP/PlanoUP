/** Marca: dois arcos que voltam ao ponto de partida (o retorno ao cliente). */
export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="16" fill="var(--mata, #1f5c4a)" />
      <path d="M20 36a13 13 0 0 1 22.6-8.8" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M44 28a13 13 0 0 1-22.6 8.8" fill="none" stroke="#f2b24c" strokeWidth="5.5" strokeLinecap="round" />
      <path d="M38.5 21.5l5.2 5.8-7.6 1.6" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Brand({ compact }: { compact?: boolean }) {
  return (
    <span className="brand">
      <Mark size={compact ? 28 : 34} />
      <span className="brand-name">
        Follow-up<small>do Corretor</small>
      </span>
    </span>
  )
}
