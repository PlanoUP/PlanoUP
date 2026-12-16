import { X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ImgHTMLAttributes, type ReactNode } from 'react'

export function Field({ label, hint, error, children, full }: { label: string; hint?: string; error?: string | null; children: ReactNode; full?: boolean }) {
  return (
    <label className={`field${full ? ' field-full' : ''}${error ? ' field-error' : ''}`}>
      <span className="field-label">{label}</span>
      {children}
      {error ? <span className="field-msg">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  )
}

export function Stepper({ label, value, onChange, max = 20 }: { label: string; value: number; onChange: (n: number) => void; max?: number }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <span className="field-label">{label}</span>
      <div className="stepper-row">
        <button type="button" className="step-btn" onClick={() => onChange(Math.max(0, value - 1))} aria-label={`Menos ${label.toLowerCase()}`} disabled={value <= 0}>
          −
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" className="step-btn" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`Mais ${label.toLowerCase()}`} disabled={value >= max}>
          +
        </button>
      </div>
    </div>
  )
}

/** Painel que sobe de baixo no celular e vira janela no computador. Fecha com Esc ou tocando fora. */
export function Sheet({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    box.current?.querySelector<HTMLElement>('input, textarea, select, button:not(.sheet-close)')?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.documentElement.classList.add('sheet-open')
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.classList.remove('sheet-open')
      prev?.focus?.({ preventScroll: true })
    }
  }, [onClose])
  return (
    <div className="sheet-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={box} className={`sheet${wide ? ' sheet-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby={id}>
        <div className="sheet-head">
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-btn sheet-close" onClick={onClose} aria-label="Fechar">
            <X size={20} />
          </button>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden="true">
        {icon}
      </div>
      <h2>{title}</h2>
      {children && <p>{children}</p>}
      {action}
    </div>
  )
}

export function Loading({ label = 'Carregando…' }: { label?: string }) {
  return (
    <div className="loading" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  )
}

/** Opções em pílulas (uma escolha). */
export function Pills<T extends string>({
  options,
  value,
  onChange,
  label,
  allowEmpty,
}: {
  options: readonly { id: T; label: string }[]
  value: T | null
  onChange: (v: T | null) => void
  label: string
  allowEmpty?: boolean
}) {
  return (
    <div className="pills" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          className={`pill${value === o.id ? ' is-on' : ''} pill-${o.id}`}
          onClick={() => onChange(allowEmpty && value === o.id ? null : o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Foto que aparece suave quando termina de carregar; enquanto isso, o fundo do quadro pulsa. */
export function Photo({ className = '', ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const ref = useRef<HTMLImageElement>(null)
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    if (ref.current?.complete && ref.current.naturalWidth) setLoaded(true)
  }, [props.src])
  return (
    <img
      ref={ref}
      decoding="async"
      {...props}
      className={`photo ${loaded ? 'is-loaded' : ''} ${className}`.trim()}
      onLoad={(e) => {
        setLoaded(true)
        props.onLoad?.(e)
      }}
      onError={(e) => {
        setLoaded(true)
        props.onError?.(e)
      }}
    />
  )
}
