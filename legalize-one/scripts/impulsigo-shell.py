"""
Gera o "primeiro quadro" estático das páginas da Impulsigo (cabeçalho + topo) a partir do app real.

O HTML vai dentro do #root de dist/impulsigo*.html: o celular pinta o topo antes de o JavaScript
terminar de carregar (melhor FCP/LCP para quem chega por anúncio). Quando o React monta, ele substitui
esse HTML pelo mesmo conteúdo — o visitante não vê diferença.

Uso (local, depois de `npm run build` e `npx vite preview --port 4173`):
    python3 scripts/impulsigo-shell.py http://localhost:4173
Rode de novo sempre que o topo de /inicio ou /corretores mudar.
"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173'
OUT = Path(__file__).parent / 'impulsigo-shell'
PAGES = {'inicio': '/inicio', 'corretores': '/corretores'}

GRAB = r"""() => {
  const layout = document.querySelector('#root > div')
  const stage = layout.querySelector('[data-stage]')
  const box = stage?.getBoundingClientRect()
  const clone = layout.cloneNode(true)
  // o palco de aparelhos vira um espaço reservado do mesmo tamanho (proporção), para nada "pular"
  const cs = clone.querySelector('[data-stage]')
  if (cs && box) {
    const ph = document.createElement('div')
    ph.className = cs.className
    ph.setAttribute('aria-hidden', 'true')
    ph.style.aspectRatio = `${Math.round(box.width)} / ${Math.round(box.height)}`
    cs.replaceWith(ph)
  }
  const main = clone.querySelector('main')
  // só o topo (primeira seção); o resto entra com o app
  while (main.children.length > 1) main.lastElementChild.remove()
  clone.querySelector('footer')?.remove()
  // telas de aparelhos dependem de medidas feitas por JS: ficam de fora do quadro estático
  clone.querySelectorAll('[inert]').forEach((e) => e.remove())
  clone.querySelectorAll('[data-discover]').forEach((e) => e.removeAttribute('data-discover'))
  return clone.outerHTML
}"""

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    pg.route('**/*supabase.co/**', lambda r: r.abort())
    for name, url in PAGES.items():
        pg.goto(BASE + url, wait_until='networkidle')
        pg.wait_for_timeout(800)
        html = pg.evaluate(GRAB)
        (OUT / f'{name}.html').write_text(html + '\n', encoding='utf-8')
        print(name, len(html), 'bytes')
    b.close()
