import { Check, ChevronDown, MessageCircle, Minus, ShieldCheck, Smartphone, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Brand } from '../components/Brand.tsx'
import { PRODUCT, supportLink } from '../config.ts'
import { Footer } from './Footer.tsx'
import { Buy, Count, Phone, PhoneShow, useInView, useReveal, useUtmify, type Screen } from './parts.tsx'
import './landing.css'

const HERO_SCREENS: Screen[] = [
  { src: '/telas/hoje.webp', alt: 'Tela Hoje: 5 pessoas para chamar, atrasados em vermelho e temperatura de cada cliente', label: 'Hoje' },
  { src: '/telas/mensagem.webp', alt: 'Mensagem pronta para o WhatsApp com o nome do cliente e o imóvel', label: 'WhatsApp' },
  { src: '/telas/resultado.webp', alt: 'Resultado em um toque: respondeu, não respondeu, visita marcada, esfriou, fechou', label: 'Resultado' },
  { src: '/telas/imoveis.webp', alt: 'Imóveis com fotos, valor e número de interessados', label: 'Imóveis' },
]

const MODULES: { id: string; title: string; text: string; points: string[]; src: string; alt: string }[] = [
  {
    id: 'hoje',
    title: 'Hoje',
    text: 'Abra de manhã e saiba por onde começar.',
    points: ['Atrasados primeiro, em vermelho', 'Quentes logo depois', 'Contato novo entra na lista no mesmo dia', 'Próximos 7 dias logo abaixo'],
    src: '/telas/hoje.webp',
    alt: 'Tela Hoje com a lista de quem chamar',
  },
  {
    id: 'funil',
    title: 'Funil',
    text: 'Cada cliente na etapa certa, do primeiro contato ao fechamento.',
    points: ['Novo, em contato, visita, proposta, negociação, fechado e frio', 'Valor potencial por etapa', 'Busca por nome, telefone ou anotação', 'Filtro por temperatura e origem'],
    src: '/telas/funil.webp',
    alt: 'Funil de vendas por etapa',
  },
  {
    id: 'imoveis',
    title: 'Imóveis',
    text: 'Seus imóveis com fotos, ligados a quem tem interesse.',
    points: ['Fotos direto da galeria do celular', 'Disponível, reservado ou vendido', 'Na ficha do cliente: os imóveis que ele quer', 'No imóvel: quem está interessado'],
    src: '/telas/imovel.webp',
    alt: 'Imóvel com fotos e clientes interessados',
  },
  {
    id: 'scripts',
    title: 'Scripts',
    text: '23 mensagens prontas para cada momento da venda.',
    points: ['Primeiro contato, retorno, visita e pós-visita', 'Proposta, objeções e fechamento', 'Reativação de 30, 60 e 90 dias', 'Edite do seu jeito; [nome] e [imóvel] entram sozinhos'],
    src: '/telas/scripts.webp',
    alt: 'Biblioteca de scripts de WhatsApp',
  },
  {
    id: 'painel',
    title: 'Painel',
    text: 'Seus números sem planilha.',
    points: ['Quantos para chamar hoje e quantos atrasados', 'Taxa de resposta dos últimos 30 dias', 'Valor em proposta e negociação', 'Contatos por etapa'],
    src: '/telas/painel.webp',
    alt: 'Painel com taxa de resposta e contatos por etapa',
  },
  {
    id: 'mais',
    title: 'Planilha e perfil',
    text: 'Os dados são seus, sempre.',
    points: ['Exporte contatos e imóveis para Excel quando quiser', 'Perfil com foto, CRECI e WhatsApp', 'Instale na tela inicial do celular', 'Carregue exemplos para treinar'],
    src: '/telas/mais.webp',
    alt: 'Tela Mais com perfil, exportar planilha e instalar no celular',
  },
]

const COMPARE: { row: string; sheet: string | boolean; crm: string | boolean; us: string | boolean }[] = [
  { row: 'Lista de quem chamar hoje', sheet: false, crm: 'Depende do sistema', us: true },
  { row: 'Mensagem pronta no WhatsApp com o nome do cliente', sheet: false, crm: 'Depende do sistema', us: true },
  { row: 'Feito para corretor autônomo usar no celular', sheet: false, crm: 'Nem sempre', us: true },
  { row: 'Imóveis ligados a quem tem interesse', sheet: 'Se você montar', crm: 'Depende do sistema', us: true },
  { row: 'Aprender a usar', sheet: 'Você monta tudo', crm: 'Treinamento, muitas telas', us: 'Minutos' },
  { row: 'Custo', sheet: 'Grátis', crm: 'Mensalidade todo mês', us: `R$ ${PRODUCT.price} uma vez` },
]

const FAQ: [string, string][] = [
  ['Preciso instalar alguma coisa?', 'Não. O app abre no navegador do celular ou do computador. Se quiser, coloque o ícone na tela inicial e ele abre em tela cheia, como um aplicativo.'],
  ['Funciona no celular?', 'Foi feito primeiro para o celular: botões grandes, uma tela por vez e tudo a um toque. Funciona no iPhone, no Android e no computador.'],
  ['Meus dados ficam onde?', 'Em servidores na nuvem (Supabase), com acesso separado por conta: só você vê seus clientes, imóveis e scripts. Detalhes na política de privacidade.'],
  ['Posso exportar meus dados?', 'Sim, a qualquer momento. Em "Mais", baixe contatos e imóveis em planilha que abre no Excel e no Google Planilhas.'],
  ['Eu já uso planilha. Vale a pena?', 'A planilha guarda, mas não lembra você de chamar ninguém. Aqui o retorno de cada cliente fica marcado e aparece no dia certo, com a mensagem pronta.'],
  ['O app manda mensagem sozinho?', 'Não. Ele abre o seu WhatsApp com a mensagem pronta e você aperta enviar. A conversa continua sua, do seu número, como você já faz hoje.'],
  ['Como recebo o acesso?', 'Depois do pagamento aprovado, crie sua conta com o mesmo e-mail da compra e pronto: o acesso é liberado na hora. No Pix, a confirmação leva poucos segundos.'],
  ['Tem mensalidade?', `Não. São R$ ${PRODUCT.price} uma vez só.`],
  ['Vem com site de corretor?', 'Não. Este produto é o sistema de follow-up. O site do corretor e um plano mensal com mais recursos são produtos separados, que ainda não estão à venda.'],
  ['E se eu não gostar?', 'Você tem 7 dias de garantia, sem precisar explicar o motivo. Peça pelo WhatsApp de suporte informando o e-mail da compra, e o valor volta inteiro pelo mesmo meio de pagamento.'],
]

function Mark({ v }: { v: string | boolean }) {
  if (v === true)
    return (
      <span className="cmp-yes">
        <Check size={20} aria-hidden="true" />
        <span className="sr-only">Sim</span>
      </span>
    )
  if (v === false)
    return (
      <span className="cmp-no">
        <X size={18} aria-hidden="true" />
        <span className="sr-only">Não</span>
      </span>
    )
  return <span className="cmp-text">{v}</span>
}

/** Demonstração de verdade dentro do celular (só carrega quando a pessoa pede). */
function DemoEmbed() {
  const [open, setOpen] = useState(false)
  return (
    <div className="lp-embed">
      <figure className="lp-phone lp-phone-live">
        <div className="lp-screen">
          {open ? (
            <iframe src="/demo" title="Demonstração do Follow-up do Corretor" />
          ) : (
            <button type="button" className="lp-embed-start" onClick={() => setOpen(true)}>
              <img src="/telas/hoje.webp" alt="" width={390} height={844} loading="lazy" />
              <span className="lp-embed-play">Tocar para testar aqui</span>
            </button>
          )}
        </div>
      </figure>
    </div>
  )
}

/** Botão fixo no celular: aparece depois da abertura e some perto da oferta e do rodapé. */
function StickyBuy({ hide }: { hide: boolean }) {
  const [past, setPast] = useState(false)
  useEffect(() => {
    const on = () => setPast(window.scrollY > window.innerHeight * 0.9)
    on()
    window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  const show = past && !hide
  return (
    <div className={`lp-sticky${show ? ' is-on' : ''}`} aria-hidden={!show} inert={!show}>
      <span>
        <strong>R$ {PRODUCT.price}</strong> pagamento único
      </span>
      <Buy label="Quero o meu" className="lp-buy-small" />
    </div>
  )
}

export default function Landing() {
  useUtmify()
  useReveal()
  const [mod, setMod] = useState(MODULES[0].id)
  const [priceRef, priceIn] = useInView<HTMLDivElement>('0px 0px 200px 0px')
  const [footRef, footIn] = useInView<HTMLDivElement>()
  const current = MODULES.find((m) => m.id === mod)!

  return (
    <div className="lp">
      <header className="lp-top">
        <div className="lp-wrap lp-top-row">
          <Brand />
          <nav className="lp-nav" aria-label="Acesso">
            <Link to="/demo" className="lp-nav-demo">
              Testar a demo
            </Link>
            <Link to="/entrar" className="lp-enter">
              Entrar
            </Link>
          </nav>
        </div>
      </header>

      <section className="lp-hero" aria-labelledby="hero-t">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-text">
            <h1 id="hero-t">Nunca mais esqueça de chamar um cliente.</h1>
            <p className="lp-sub">
              Todo dia o app monta a lista de quem você precisa chamar e abre o WhatsApp com a mensagem pronta, com o nome do cliente e o imóvel que ele quer. Funil, imóveis e planilha no mesmo lugar.
            </p>
            <div className="lp-cta">
              <Buy />
              <Link to="/demo" className="lp-ghost">
                Testar agora, sem cadastro
              </Link>
            </div>
            <ul className="lp-seals" aria-label="Condições">
              <li>
                <Check size={16} aria-hidden="true" /> Pagamento único
              </li>
              <li>
                <Check size={16} aria-hidden="true" /> Sem mensalidade
              </li>
              <li>
                <ShieldCheck size={16} aria-hidden="true" /> Garantia de 7 dias
              </li>
            </ul>
          </div>
          <div className="lp-hero-art">
            <PhoneShow screens={HERO_SCREENS} eager />
          </div>
        </div>
      </section>

      <section className="lp-pain" aria-labelledby="dor">
        <div className="lp-wrap">
          <h2 id="dor" data-reveal>
            O lead não disse não. Ele só não ouviu mais falar de você.
          </h2>
          <ol className="lp-scene">
            <li data-reveal>
              <time>Sábado, 21h47</time>
              <p>Chega uma mensagem pelo Instagram: "Ainda tem aquela casa de 3 quartos?". Você responde, ela gosta e diz que vai ver com o marido.</p>
            </li>
            <li data-reveal>
              <time>Segunda a quarta</time>
              <p>Visita, proposta de outro cliente, cartório, plantão. O nome dela some no meio de centenas de conversas do WhatsApp.</p>
            </li>
            <li data-reveal>
              <time>Quinta, 10h</time>
              <p>Você lembra e chama. Ela responde: "Ah, já fechamos com outro corretor". Não foi preço. Foi quem chamou primeiro.</p>
            </li>
          </ol>
          <p className="lp-pain-q" data-reveal>
            Quantos clientes você atendeu no último mês? Quantos você chamou de novo no dia certo?
          </p>
        </div>
      </section>

      <section className="lp-sec" aria-labelledby="como">
        <div className="lp-wrap">
          <h2 id="como" data-reveal>
            Como funciona
          </h2>
          <ol className="lp-steps">
            <li data-reveal>
              <Phone src="/telas/novo.webp" alt="Cadastro de contato com nome, WhatsApp e origem" />
              <h3>Cadastre o cliente</h3>
              <p>Nome, WhatsApp e de onde veio. Leva menos de um minuto, direto do celular.</p>
            </li>
            <li data-reveal>
              <Phone src="/telas/hoje.webp" alt="Lista de quem chamar hoje" />
              <h3>A lista de hoje fica pronta</h3>
              <p>Quem você precisa chamar aparece sozinho, na ordem certa: atrasados, depois os quentes.</p>
            </li>
            <li data-reveal>
              <Phone src="/telas/resultado.webp" alt="Botões de resultado depois de chamar no WhatsApp" />
              <h3>Chame e marque como foi</h3>
              <p>Um toque abre o WhatsApp com o script. Na volta, outro toque registra o resultado e agenda o próximo retorno.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="lp-sec lp-demo" aria-labelledby="demo-t">
        <div className="lp-wrap lp-demo-grid">
          <div data-reveal>
            <h2 id="demo-t">Teste agora, sem cadastro.</h2>
            <p className="lp-lead">
              A demonstração é o app de verdade, com clientes e imóveis fictícios. Mande a mensagem, marque o resultado, mova no funil. Nada é salvo e ninguém recebe mensagem.
            </p>
            <Link to="/demo" className="lp-buy lp-buy-dark">
              <Smartphone size={20} aria-hidden="true" /> Abrir a demonstração
            </Link>
          </div>
          <DemoEmbed />
        </div>
      </section>

      <section className="lp-sec" aria-labelledby="modulos">
        <div className="lp-wrap">
          <h2 id="modulos" data-reveal>
            Todo o seu processo em um lugar
          </h2>
          <div className="lp-mod-tabs" role="tablist" aria-label="Partes do sistema">
            {MODULES.map((m) => (
              <button key={m.id} type="button" role="tab" aria-selected={mod === m.id} className={mod === m.id ? 'is-on' : ''} onClick={() => setMod(m.id)}>
                {m.title}
              </button>
            ))}
          </div>
          <div className="lp-mod" role="tabpanel" aria-label={current.title}>
            <div className="lp-mod-phone" key={current.id}>
              <Phone src={current.src} alt={current.alt} />
            </div>
            <div className="lp-mod-text" key={`${current.id}-t`}>
              <h3>{current.text}</h3>
              <ul>
                {current.points.map((p) => (
                  <li key={p}>
                    <Check size={20} aria-hidden="true" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="lp-nums" data-reveal>
            <p>
              <Count to={23} />
              <span>scripts de WhatsApp prontos</span>
            </p>
            <p>
              <Count to={7} />
              <span>etapas no funil</span>
            </p>
            <p>
              <Count to={5} />
              <span>resultados em um toque</span>
            </p>
            <p>
              <Count to={0} prefix="R$ " />
              <span>de mensalidade</span>
            </p>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-compare" aria-labelledby="comparar">
        <div className="lp-wrap">
          <h2 id="comparar" data-reveal>
            Planilha, CRM de mensalidade ou Follow-up?
          </h2>
          <div className="lp-table-wrap" data-reveal>
            <table className="lp-table">
              <thead>
                <tr>
                  <th scope="col">
                    <span className="sr-only">Recurso</span>
                  </th>
                  <th scope="col">Planilha solta</th>
                  <th scope="col">CRM de mensalidade</th>
                  <th scope="col" className="cmp-us">
                    Follow-up do Corretor
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((r) => (
                  <tr key={r.row}>
                    <th scope="row">{r.row}</th>
                    <td data-label="Planilha">
                      <Mark v={r.sheet} />
                    </td>
                    <td data-label="CRM mensal">
                      <Mark v={r.crm} />
                    </td>
                    <td data-label="Follow-up" className="cmp-us">
                      <Mark v={r.us} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="lp-not" data-reveal>
            <h3>O que não está incluído</h3>
            <ul>
              <li>
                <Minus size={18} aria-hidden="true" /> Site de corretor com seus imóveis (produto separado, ainda não à venda)
              </li>
              <li>
                <Minus size={18} aria-hidden="true" /> Envio automático de mensagens: você envia pelo seu WhatsApp
              </li>
              <li>
                <Minus size={18} aria-hidden="true" /> Plano mensal com equipe e mais recursos (futuro, opcional)
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-offer" id="comprar" aria-labelledby="preco">
        <div className="lp-wrap" ref={priceRef}>
          <div className="lp-price-card" data-reveal>
            <h2 id="preco">Follow-up do Corretor</h2>
            <p className="lp-amount">
              <span>R$</span>
              {PRODUCT.price}
            </p>
            <p className="lp-once">pagamento único, sem mensalidade</p>
            <ul className="lp-price-list">
              <li>
                <Check size={18} aria-hidden="true" /> Hoje, funil, imóveis com fotos, 23 scripts, painel e planilha
              </li>
              <li>
                <Check size={18} aria-hidden="true" /> Acesso na hora: crie a conta com o e-mail da compra
              </li>
              <li>
                <Check size={18} aria-hidden="true" /> Pix ou cartão de crédito{PRODUCT.installments ? `, em até ${PRODUCT.installments}x` : ''}
              </li>
              <li>
                <Check size={18} aria-hidden="true" /> Celular e computador
              </li>
            </ul>
            <Buy className="lp-buy-wide" />
            <div className="lp-guarantee">
              <ShieldCheck size={30} aria-hidden="true" />
              <div>
                <strong>Garantia incondicional de 7 dias.</strong> Use com seus clientes de verdade. Se não servir, peça o reembolso em até 7 dias da compra e receba 100% de volta, pelo mesmo meio de pagamento.{' '}
                <a href={supportLink('Olá! Quero pedir o reembolso do Follow-up do Corretor. E-mail da compra: ')} target="_blank" rel="noreferrer">
                  Como pedir: mensagem no WhatsApp de suporte com o e-mail da compra.
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="lp-sec lp-faq" aria-labelledby="duvidas">
        <div className="lp-wrap lp-faq-wrap">
          <h2 id="duvidas" data-reveal>
            Dúvidas
          </h2>
          <div>
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <ChevronDown size={20} aria-hidden="true" />
                </summary>
                <p>{a}</p>
              </details>
            ))}
            <p className="lp-faq-more">
              Ficou outra dúvida?{' '}
              <a href={supportLink('Olá! Tenho uma dúvida sobre o Follow-up do Corretor.')} target="_blank" rel="noreferrer">
                <MessageCircle size={16} aria-hidden="true" /> Pergunte no WhatsApp
              </a>
            </p>
          </div>
        </div>
      </section>

      <section className="lp-final" aria-labelledby="final">
        <div className="lp-wrap">
          <h2 id="final" data-reveal>
            Amanhã de manhã, abra o app e saiba exatamente quem chamar.
          </h2>
          <div className="lp-cta" data-reveal>
            <Buy />
            <Link to="/demo" className="lp-ghost lp-ghost-light">
              Testar a demonstração
            </Link>
          </div>
        </div>
      </section>

      <div ref={footRef}>
        <Footer />
      </div>
      <StickyBuy hide={priceIn || footIn} />
    </div>
  )
}
