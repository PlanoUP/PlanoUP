// Finaliza as páginas de entrada da Impulsigo a partir de dist/impulsigo.html (build separado,
// vite.impulsigo.config.ts — só React, roteador e as páginas comerciais):
// - dist/impulsigo.html (/inicio) e dist/impulsigo-corretores.html (/corretores);
// - pré-carregamento das fontes do topo e o "primeiro quadro" estático (scripts/impulsigo-shell/*.html),
//   que aparece antes do JavaScript e é trocado pela página ao carregar.
// O index.html da Legalize não muda. O vercel.json aponta /inicio e /corretores para estes arquivos.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
const base = readFileSync(new URL('impulsigo.html', dist), 'utf8')
if (!/<script[^>]+src="\/assets\//.test(base)) throw new Error('impulsigo-html: dist/impulsigo.html sem script (rode o build da Impulsigo antes)')

// Fontes usadas no topo (subconjunto latino): evitam a troca de fonte depois da primeira pintura.
const fonts = readdirSync(new URL('assets/', dist))
  .filter((f) => /^inter(-tight)?-latin-wght-normal-.*\.woff2$/.test(f))
  .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>`)

function page(file, shellName) {
  const shellUrl = new URL(`./impulsigo-shell/${shellName}.html`, import.meta.url)
  const shell = existsSync(shellUrl) ? readFileSync(shellUrl, 'utf8').trim() : ''
  const out = base
    .replace('</head>', `  ${fonts.join('\n    ')}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${shell}</div>`)
  writeFileSync(new URL(file, dist), out)
  console.log(`dist/${file} gerado${shell ? ' (com primeiro quadro)' : ''}`)
}

page('impulsigo-corretores.html', 'corretores')
page('impulsigo.html', 'inicio')
