// Gera as páginas de entrada da Impulsigo a partir de dist/index.html (mesmos scripts e estilos):
// - dist/impulsigo.html (/inicio) e dist/impulsigo-corretores.html (/corretores);
// - título, descrição e Open Graph da Impulsigo para quem não executa JavaScript (WhatsApp, LinkedIn, buscadores);
// - pré-carregamento das fontes do topo e o "primeiro quadro" estático (scripts/impulsigo-shell/*.html),
//   que aparece antes do JavaScript e é trocado pelo app ao carregar.
// O index.html da Legalize não muda. O vercel.json aponta /inicio e /corretores para estes arquivos.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
const html = readFileSync(new URL('index.html', dist), 'utf8')
const head = readFileSync(new URL('./impulsigo-head.html', import.meta.url), 'utf8').trim()

const scripts = [...html.matchAll(/<(?:script|link rel="modulepreload"|link rel="stylesheet")[^>]*>(?:<\/script>)?/g)].map((m) => m[0])
if (!scripts.some((s) => s.startsWith('<script'))) throw new Error('impulsigo-html: nenhum script encontrado em dist/index.html')

// Fontes usadas no topo (subconjunto latino): evitam a troca de fonte depois da primeira pintura.
const fonts = readdirSync(new URL('assets/', dist))
  .filter((f) => /^inter(-tight)?-latin-wght-normal-.*\.woff2$/.test(f))
  .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin>`)

function page(file, shellName) {
  const shellUrl = new URL(`./impulsigo-shell/${shellName}.html`, import.meta.url)
  const shell = existsSync(shellUrl) ? readFileSync(shellUrl, 'utf8').trim() : ''
  const out = `<!doctype html>
<html lang="pt-BR">
  <head>
    ${head.split('\n').map((l) => l.trim()).join('\n    ')}
    ${[...fonts, ...scripts].join('\n    ')}
  </head>
  <body>
    <div id="root">${shell}</div>
  </body>
</html>
`
  writeFileSync(new URL(file, dist), out)
  console.log(`dist/${file} gerado${shell ? ' (com primeiro quadro)' : ''}`)
}

page('impulsigo.html', 'inicio')
page('impulsigo-corretores.html', 'corretores')
