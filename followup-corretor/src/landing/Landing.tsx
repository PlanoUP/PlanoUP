import { Check, ChevronDown, ShieldCheck } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link } from 'react-router'
import { Brand } from '../components/Brand.tsx'
import './landing.css'

const CHECKOUT = (import.meta.env.VITE_CHECKOUT_URL as string | undefined)?.trim() || ''
const PIXEL = (import.meta.env.VITE_UTMIFY_PIXEL_ID as string | undefined)?.trim() || ''
const PASS = /^(utm_[a-z]+|src|sck|xcod|fbclid|gclid)$/i

/** Link do checkout levando junto as UTMs da visita (origem do anúncio). */
function useCheckoutUrl(): string {
  return useMemo(() => {
    if (!CHECKOUT) return ''
    try {
      const url = new URL(CHECKOUT)
      new URLSearchParams(window.location.search).forEach((v, k) => {
        if (PASS.test(k) && !url.searchParams.has(k)) url.searchParams.set(k, v)
      })
      return url.toString()
    } catch {
      return CHECKOUT
    }
  }, [])
}

/** Pixel e UTMs da Utmify, só se o ID estiver configurado. */
function useUtmify() {
  useEffect(() => {
    if (!PIXEL || document.getElementById('utmify-pixel')) return
    ;(window as unknown as { pixelId: string }).pixelId = PIXEL
    const pixel = document.createElement('script')
    pixel.id = 'utmify-pixel'
    pixel.async = true
    pixel.defer = true
    pixel.src = 'https://cdn.utmify.com.br/scripts/pixel/pixel.js'
    document.head.appendChild(pixel)
    const utms = document.createElement('script')
    utms.src = 'https://cdn.utmify.com.br/scripts/utms/latest.js'
    utms.async = true
    utms.defer = true
    utms.setAttribute('data-utmify-prevent-xcod-sck', '')
    utms.setAttribute('data-utmify-prevent-subids', '')
    document.head.appendChild(utms)
  }, [])
}

function Buy({ label = 'Quero o meu por R$ 97', wide }: { label?: string; wide?: boolean }) {
  const href = useCheckoutUrl()
  if (!href)
    return (
      <span className={`lp-buy is-off${wide ? ' lp-buy-wide' : ''}`} aria-disabled="true">
        Vendas abrem em breve
      </span>
    )
  return (
    <a className={`lp-buy${wide ? ' lp-buy-wide' : ''}`} href={href}>
      {label}
    </a>
  )
}

function Phone({ src, alt, eager }: { src: string; alt: string; eager?: boolean }) {
  return (
    <figure className="lp-phone">
      <img src={src} alt={alt} width={390} height={844} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} />
    </figure>
  )
}

const INCLUDED = [
  ['Lista de quem chamar hoje', 'Atrasados primeiro, quentes logo depois. Abre e já sabe por onde começar.'],
  ['WhatsApp com mensagem pronta', 'Um toque abre a conversa com o nome do cliente e o imóvel que ele quer.'],
  ['Resultado em um toque', 'Respondeu, não respondeu, visita marcada, esfriou ou fechou: o próximo retorno é agendado sozinho.'],
  ['Funil de vendas', 'Do primeiro contato ao fechamento, com valor de cada negócio, origem, busca e filtros.'],
  ['Cadastro de imóveis com fotos', 'Fotos direto da galeria, valor, quartos, situação. E quem tem interesse em cada um.'],
  ['23 scripts de WhatsApp', 'Primeiro contato, pós-visita, objeção de preço, fechamento, reativação e pedido de indicação. Edite como quiser.'],
  ['Exportar para planilha', 'Seus contatos e imóveis em Excel a qualquer momento. Os dados são seus.'],
  ['Funciona no celular', 'Instale na tela inicial e abra como um aplicativo. Também funciona no computador.'],
]

const FAQ = [
  ['O app manda mensagem sozinho?', 'Não. Ele abre o seu WhatsApp com a mensagem pronta e você aperta enviar. A conversa continua sendo sua, do seu número, como você já faz hoje.'],
  ['Tem mensalidade?', 'Não. São R$ 97 uma vez só.'],
  ['Como recebo o acesso?', 'Logo depois do pagamento você recebe um código de acesso e o link para criar sua conta. Em dois minutos você está dentro.'],
  ['Funciona no iPhone e no Android?', 'Sim. Funciona no navegador de qualquer celular e você pode colocar o ícone na tela inicial. No computador também.'],
  ['Preciso saber mexer com tecnologia?', 'Não. São telas simples, com botões grandes. E dá para carregar exemplos para treinar antes de usar com clientes de verdade.'],
  ['Outras pessoas veem meus clientes?', 'Não. Cada conta só enxerga os próprios contatos, imóveis e scripts.'],
  ['Vem com site de corretor?', 'Não. Este produto é o sistema de follow-up. O site do corretor é um produto separado, que ainda não está à venda.'],
  ['E se eu não gostar?', 'Você tem 7 dias de garantia. Pediu o reembolso dentro do prazo, recebe o valor de volta.'],
]

export default function Landing() {
  useUtmify()
  return (
    <div className="lp">
      <header className="lp-top">
        <Brand />
        <nav className="lp-nav" aria-label="Acesso">
          <Link to="/demo">Ver demonstração</Link>
          <Link to="/entrar" className="lp-enter">
            Entrar
          </Link>
        </nav>
      </header>

      <section className="lp-hero">
        <div className="lp-hero-text">
          <h1>O cliente que você esqueceu de chamar comprou com outro corretor.</h1>
          <p className="lp-sub">
            O Follow-up do Corretor mostra todo dia quem você precisa chamar, com a mensagem pronta no WhatsApp. Funil, imóveis e scripts num app simples, no seu celular.
          </p>
          <div className="lp-cta">
            <Buy />
            <Link to="/demo" className="lp-ghost">
              Testar a demonstração
            </Link>
          </div>
          <p className="lp-note">Pagamento único. Sem mensalidade. 7 dias de garantia.</p>
        </div>
        <div className="lp-hero-art">
          <Phone src="/telas/hoje.webp" alt="Tela Hoje do app: 5 pessoas para chamar, com os atrasados primeiro e botão de WhatsApp em cada contato" eager />
        </div>
      </section>

      <section className="lp-pain" aria-labelledby="dor">
        <h2 id="dor">Venda de imóvel se perde no silêncio, não no "não".</h2>
        <div className="lp-pain-grid">
          <p>O lead chegou no sábado à noite. Você lembrou dele na quarta. Ele já estava visitando com outro.</p>
          <p>A planilha que você começou em janeiro parou em fevereiro. O caderno ficou no carro.</p>
          <p>Toda vez é a mesma mensagem escrita do zero, e o retorno de 30 dias nunca acontece.</p>
        </div>
      </section>

      <section className="lp-how" aria-labelledby="como">
        <h2 id="como">Como funciona</h2>
        <ol className="lp-steps">
          <li>
            <Phone src="/telas/hoje.webp" alt="Lista de quem chamar hoje" />
            <h3>Abra o Hoje</h3>
            <p>Quem você precisa chamar aparece sozinho, na ordem certa. Contato novo entra na lista no mesmo dia.</p>
          </li>
          <li>
            <Phone src="/telas/mensagem.webp" alt="Mensagem pronta com o nome do cliente e o imóvel de interesse" />
            <h3>Toque em WhatsApp</h3>
            <p>A mensagem vem pronta, com o primeiro nome do cliente e o imóvel que ele quer. Ajuste se quiser e envie.</p>
          </li>
          <li>
            <Phone src="/telas/resultado.webp" alt="Botões de resultado: respondeu, não respondeu, visita marcada, esfriou, fechou" />
            <h3>Marque como foi</h3>
            <p>Um toque registra o resultado, muda a etapa e agenda o próximo retorno. Amanhã ele volta para a sua lista na hora certa.</p>
          </li>
        </ol>
      </section>

      <section className="lp-screens" aria-labelledby="telas">
        <h2 id="telas">Todo o processo em um lugar</h2>
        <div className="lp-shots">
          <figure>
            <Phone src="/telas/funil.webp" alt="Funil com etapas Novo, Em contato, Visita, Proposta" />
            <figcaption>Funil por etapa, com valor de cada negócio</figcaption>
          </figure>
          <figure>
            <Phone src="/telas/imoveis.webp" alt="Lista de imóveis com valor, quartos e interessados" />
            <figcaption>Imóveis com fotos e quem tem interesse</figcaption>
          </figure>
          <figure>
            <Phone src="/telas/scripts.webp" alt="Biblioteca de scripts de WhatsApp por etapa" />
            <figcaption>Scripts prontos para cada momento</figcaption>
          </figure>
          <figure>
            <Phone src="/telas/painel.webp" alt="Painel com contatos por etapa e taxa de resposta" />
            <figcaption>Painel com taxa de resposta</figcaption>
          </figure>
        </div>
        <p className="lp-shots-note">Telas reais do app com dados fictícios.</p>
      </section>

      <section className="lp-included" aria-labelledby="incluso">
        <h2 id="incluso">O que você recebe</h2>
        <ul>
          {INCLUDED.map(([t, d]) => (
            <li key={t}>
              <Check size={22} aria-hidden="true" />
              <span>
                <strong>{t}</strong>
                {d}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="lp-price" id="comprar" aria-labelledby="preco">
        <div className="lp-price-card">
          <h2 id="preco">Follow-up do Corretor</h2>
          <p className="lp-amount">
            <span>R$</span>97
          </p>
          <p className="lp-once">pagamento único, sem mensalidade</p>
          <Buy wide />
          <div className="lp-guarantee">
            <ShieldCheck size={28} aria-hidden="true" />
            <p>
              <strong>Garantia de 7 dias.</strong> Use com seus clientes de verdade. Se não servir para você, peça o reembolso dentro de 7 dias e recebe o valor de volta.
            </p>
          </div>
        </div>
      </section>

      <section className="lp-faq" aria-labelledby="duvidas">
        <h2 id="duvidas">Dúvidas</h2>
        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <ChevronDown size={20} aria-hidden="true" />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <section className="lp-final">
        <h2>Amanhã de manhã, abra o app e saiba exatamente quem chamar.</h2>
        <Buy />
      </section>

      <footer className="lp-foot">
        <Brand compact />
        <p>
          Já comprou? <Link to="/criar-conta">Criar minha conta</Link> ou <Link to="/entrar">entrar</Link>.
        </p>
      </footer>
    </div>
  )
}
