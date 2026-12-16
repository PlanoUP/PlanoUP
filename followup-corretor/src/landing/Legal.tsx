import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Brand } from '../components/Brand.tsx'
import { PRODUCT, supportLink, supportPhoneLabel } from '../config.ts'
import { Footer } from './Footer.tsx'
import './landing.css'

const UPDATED = '16 de dezembro de 2026'

function Seller() {
  return PRODUCT.ownerName ? (
    <>
      {PRODUCT.ownerName}
      {PRODUCT.ownerDoc ? `, ${PRODUCT.ownerDoc}` : ''}, sob a marca {PRODUCT.brand}
    </>
  ) : (
    <>a {PRODUCT.brand}</>
  )
}

function LegalFrame({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} · Follow-up do Corretor`
    if (window.location.hash) document.getElementById(window.location.hash.slice(1))?.scrollIntoView()
  }, [title])
  const contact = (
    <a href={supportLink()} target="_blank" rel="noreferrer">
      WhatsApp {supportPhoneLabel}
    </a>
  )
  return (
    <div className="lp">
      <header className="lp-top">
        <div className="lp-wrap lp-top-row">
          <Link to="/" aria-label="Página inicial">
            <Brand />
          </Link>
        </div>
      </header>
      <main className="lp-wrap lp-legal">
        <h1>{title}</h1>
        <p className="lp-legal-date">Atualizado em {UPDATED}. Dúvidas: {contact}{PRODUCT.supportEmail ? ` ou ${PRODUCT.supportEmail}` : ''}.</p>
        {children}
      </main>
      <Footer />
    </div>
  )
}

export function Terms() {
  return (
    <LegalFrame title="Termos de uso">
      <h2>1. O que você está comprando</h2>
      <p>
        O Follow-up do Corretor é um aplicativo na internet (acessado pelo navegador do celular ou do computador) para organizar contatos, imóveis e retornos de clientes. É vendido por <Seller />. A compra dá
        direito a uma conta de uso individual, sem mensalidade, em um destes planos:
      </p>
      <ul>
        <li>Essencial (R$ {PRODUCT.price}): tela Hoje, funil, imóveis, scripts, painel, exportação em planilha e perfil.</li>
        <li>
          Pro (R$ {PRODUCT.pricePro}): tudo do Essencial, mais um site público do corretor em um endereço do Follow-up (ex.: /c/seu-nome) com os imóveis cadastrados no app, formulário de
          contato que envia os pedidos para o funil, scripts extras de captação e reativação e prioridade no atendimento pelo WhatsApp.
        </li>
      </ul>
      <p>
        Quem comprou o Essencial pode passar para o Pro pagando a diferença (R$ {PRODUCT.priceUpgrade}), sem perder dados. Se o upgrade for reembolsado, a conta volta ao Essencial e o site sai do ar; os
        dados continuam na conta.
      </p>
      <h2>2. Pagamento e acesso</h2>
      <p>
        O pagamento é único e processado pela Cakto, por Pix ou cartão. Assim que o pagamento é aprovado, você cria sua conta em /criar-conta com o mesmo e-mail usado na compra. Cada compra libera uma conta.
      </p>
      <h2>3. Por quanto tempo</h2>
      <p>
        O acesso não tem mensalidade nem prazo de vencimento enquanto o produto estiver em operação. Se um dia ele for descontinuado, avisaremos com pelo menos 60 dias de antecedência, e você poderá baixar seus
        dados em planilha antes disso.
      </p>
      <h2 id="reembolso">4. Garantia e reembolso em 7 dias</h2>
      <p>
        Você pode desistir em até 7 dias corridos da data da compra, sem precisar explicar o motivo, e recebe 100% do valor de volta. Para pedir, mande uma mensagem no{' '}
        <a href={supportLink('Olá! Quero pedir o reembolso do Follow-up do Corretor. E-mail da compra: ')} target="_blank" rel="noreferrer">
          WhatsApp de suporte
        </a>{' '}
        com o e-mail da compra; também é possível pedir pelos canais da Cakto. O estorno é feito pelo mesmo meio de pagamento, no prazo da Cakto e da operadora do cartão. Depois do reembolso (ou de uma contestação
        da compra no cartão), a conta ligada àquele pedido é suspensa.
      </p>
      <h2>5. Como usar</h2>
      <p>
        A conta é pessoal: não compartilhe a senha. O app não envia mensagens sozinho; ele abre o seu WhatsApp com o texto pronto e o envio é feito por você. Você é responsável pelo que envia e por ter autorização
        para guardar os dados dos seus clientes, conforme a Lei Geral de Proteção de Dados (LGPD).
      </p>
      <h2>6. Seus dados</h2>
      <p>
        Os contatos, imóveis e anotações que você cadastra são seus. Você pode exportar tudo em planilha a qualquer momento e pedir a exclusão da conta pelo suporte. Veja a <Link to="/privacidade">política de
        privacidade</Link>.
      </p>
      <h2>7. Disponibilidade</h2>
      <p>
        Trabalhamos para o app ficar no ar o tempo todo, mas podem acontecer interrupções para manutenção ou por falha de terceiros (internet, hospedagem). Recomendamos exportar seus dados de tempos em tempos.
      </p>
      <h2>8. O que não está incluído</h2>
      <p>
        Envio automático de mensagens, integração oficial com o WhatsApp, atendimento por inteligência artificial, domínio próprio, anúncios e geração de tráfego não fazem parte deste produto. O site do plano
        Pro organiza e recebe os contatos; os visitantes vêm da divulgação feita por você. Não garantimos vendas nem número de contatos.
      </p>
      <h2>9. Mudanças nestes termos</h2>
      <p>Se estes termos mudarem, a nova versão fica nesta página com a data de atualização. Mudanças que reduzam seus direitos não valem para compras já feitas.</p>
      <h2>10. Foro</h2>
      <p>Fica eleito o foro do domicílio do consumidor para resolver qualquer questão sobre estes termos.</p>
    </LegalFrame>
  )
}

export function Privacy() {
  return (
    <LegalFrame title="Política de privacidade">
      <h2>Quem cuida dos dados</h2>
      <p>
        O Follow-up do Corretor é vendido por <Seller />. Para os dados da sua compra e da sua conta, somos os controladores. Para os dados dos seus clientes que você cadastra no app, você é o controlador e nós
        apenas guardamos e processamos esses dados para você usar o app (operadores), conforme a LGPD.
      </p>
      <h2>Quais dados usamos</h2>
      <ul>
        <li>Compra: nome, e-mail, telefone, valor e forma de pagamento, enviados pela Cakto quando o pagamento é aprovado ou reembolsado. Os dados do cartão ficam só com a Cakto.</li>
        <li>Conta: e-mail e senha (guardada criptografada pelo provedor de login), nome, WhatsApp, cidade, CRECI e foto, se você informar.</li>
        <li>Conteúdo do app: contatos, imóveis, fotos, anotações e scripts que você cadastra.</li>
        <li>Site do plano Pro: os dados que você publica (nome, foto, CRECI, WhatsApp, imóveis) ficam públicos no seu site; os contatos que visitantes enviam pelo formulário (nome, WhatsApp e mensagem) vão para a sua conta.</li>
        <li>Navegação na página de vendas: páginas vistas e origem da visita (UTMs), por pixel de anúncios, para medir campanhas.</li>
      </ul>
      <h2>Para que usamos</h2>
      <p>Liberar e manter seu acesso, fazer o app funcionar, dar suporte, cumprir obrigações legais e fiscais e medir o resultado de anúncios. Não vendemos seus dados nem os dados dos seus clientes.</p>
      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>Cakto: processamento do pagamento e reembolso.</li>
        <li>Supabase: banco de dados, login e armazenamento de fotos.</li>
        <li>Vercel: hospedagem do app e da página.</li>
        <li>Utmify e plataformas de anúncio (como Meta): medição de campanhas, só na página de vendas.</li>
      </ul>
      <h2>Por quanto tempo</h2>
      <p>
        Enquanto sua conta existir. Se você pedir a exclusão, apagamos a conta e o conteúdo em até 30 dias, exceto o que a lei manda guardar (como registros da compra para fins fiscais).
      </p>
      <h2>Segurança</h2>
      <p>Cada conta só acessa os próprios dados, com regras aplicadas no próprio banco de dados. A conexão é sempre criptografada (HTTPS).</p>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir acesso, correção, exportação ou exclusão dos seus dados, e tirar dúvidas sobre o uso deles, pelo{' '}
        <a href={supportLink('Olá! Tenho um pedido sobre meus dados no Follow-up do Corretor.')} target="_blank" rel="noreferrer">
          WhatsApp de suporte
        </a>
        . A exportação também está no próprio app, em "Mais".
      </p>
    </LegalFrame>
  )
}
