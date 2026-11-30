// Gera dist/impulsigo.html: o mesmo app (mesmos scripts de dist/index.html), com título, descrição e
// Open Graph da Impulsigo para quem não executa JavaScript (WhatsApp, LinkedIn, buscadores).
// O vercel.json serve /inicio e /corretores com este arquivo. O index.html da Legalize não muda.
import { readFileSync, writeFileSync } from 'node:fs'

const dist = new URL('../dist/', import.meta.url)
const html = readFileSync(new URL('index.html', dist), 'utf8')
const head = readFileSync(new URL('./impulsigo-head.html', import.meta.url), 'utf8').trim()

const scripts = [...html.matchAll(/<(?:script|link rel="modulepreload"|link rel="stylesheet")[^>]*>(?:<\/script>)?/g)].map((m) => m[0])
if (!scripts.some((s) => s.startsWith('<script'))) throw new Error('impulsigo-html: nenhum script encontrado em dist/index.html')

const out = `<!doctype html>
<html lang="pt-BR">
  <head>
    ${head.split('\n').join('\n    ')}
    ${scripts.join('\n    ')}
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`
writeFileSync(new URL('impulsigo.html', dist), out)
console.log('dist/impulsigo.html gerado')
