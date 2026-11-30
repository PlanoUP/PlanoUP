import { encode } from 'uqr'

/**
 * QR Code gerado no próprio navegador (sem serviço externo): o link fica dentro do código e nada é
 * enviado a terceiros. Carregue este módulo sob demanda (`import('@/lib/qr')`) — só telas que mostram
 * QR precisam dele.
 */
export function qrMatrix(text: string): boolean[][] {
  // Correção "M" (15%): continua legível impresso em placa ou com pequenos riscos.
  return encode(text, { ecc: 'M', border: 0 }).data
}

/** Caminho SVG (um quadrado por módulo escuro), para desenhar em `<svg viewBox="0 0 n n">`. */
export function qrSvgPath(matrix: boolean[][]): string {
  let d = ''
  matrix.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) d += `M${x} ${y}h1v1h-1z`
    })
  })
  return d
}

/** PNG pronto para imprimir (margem branca de 4 módulos, como pede a norma). */
export function qrPngBlob(text: string, size = 1200): Promise<Blob> {
  const matrix = qrMatrix(text)
  const quiet = 4
  const cells = matrix.length + quiet * 2
  const scale = Math.max(1, Math.floor(size / cells))
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = cells * scale
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#0b1f4d'
  matrix.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark) ctx.fillRect((x + quiet) * scale, (y + quiet) * scale, scale, scale)
    })
  })
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('png'))), 'image/png'))
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
