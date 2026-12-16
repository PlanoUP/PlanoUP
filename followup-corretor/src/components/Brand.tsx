import { useId } from 'react'

/**
 * Marca: balão de conversa com uma casa dentro e o aviso âmbar de "hora de chamar".
 * WhatsApp + imóvel + lembrete de retorno, legível de 16 px a 512 px.
 */
export function Mark({ size = 32, live }: { size?: number; live?: boolean }) {
  const id = useId().replace(/:/g, '')
  return (
    <svg className={`mark${live ? ' mark-live' : ''}`} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`mk-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b7d5e" />
          <stop offset="1" stopColor="#16473a" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#mk-${id})`} />
      <g className="mark-bubble">
        <path d="M12 21a7 7 0 0 1 7-7h24a7 7 0 0 1 7 7v15a7 7 0 0 1-7 7H28l-9 8.5V43a7 7 0 0 1-7-7z" fill="#fff" />
        <path d="M22.5 30.5 31 23l8.5 7.5M25.5 29v7.5h11V29" fill="none" stroke="#1f5c4a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <circle className="mark-ring" cx="49" cy="15" r="7.5" fill="none" stroke="#f2b24c" strokeWidth="2" />
      <circle className="mark-dot" cx="49" cy="15" r="7.5" fill="#f2b24c" stroke="#1e5a48" strokeWidth="3.5" />
    </svg>
  )
}

export function Brand({ compact, live }: { compact?: boolean; live?: boolean }) {
  return (
    <span className="brand">
      <Mark size={compact ? 30 : 38} live={live} />
      <span className="brand-name">
        Follow-up<small>do Corretor</small>
      </span>
    </span>
  )
}
