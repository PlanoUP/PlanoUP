import { useEffect, useRef, useState } from 'react'
import { SITE } from '../config'

/** A assinatura do CEO, escrita a tinta azul uma única vez quando a seção aparece na tela. */
export function Signature() {
  const ref = useRef<HTMLDivElement>(null)
  const [signed, setSigned] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || !('IntersectionObserver' in window)) {
      setSigned(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSigned(true)
          io.disconnect()
        }
      },
      { threshold: 0.3 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div ref={ref} className={`signature${signed ? ' is-signed' : ''}`}>
      <span className="signature-name" aria-hidden="true">
        {SITE.ceoName}
      </span>
      <span className="signature-role">
        <b>{SITE.ceoName}</b>, {SITE.ceoRole}
      </span>
    </div>
  )
}
