import { Link } from 'react-router'
import { Brand } from '../components/Brand.tsx'
import { anySalesOpen, PRODUCT, supportLink, supportPhoneLabel } from '../config.ts'

/** Rodapé de confiança: responsável, suporte, reembolso, termos e privacidade. */
export function Footer() {
  const year = new Date().getFullYear()
  return (
    <footer className="lp-foot">
      <div className="lp-wrap lp-foot-grid">
        <div className="lp-foot-brand">
          <Brand />
          <p>
            Um produto {PRODUCT.brand}.
            {PRODUCT.ownerName && (
              <>
                {' '}
                Vendido por {PRODUCT.ownerName}
                {PRODUCT.ownerDoc ? `, ${PRODUCT.ownerDoc}` : ''}.
              </>
            )}
          </p>
          {anySalesOpen() && <p className="lp-foot-pay">Pagamento processado pela Cakto. Não recebemos os dados do seu cartão.</p>}
        </div>
        <nav aria-label="Ajuda">
          <h2>Ajuda</h2>
          <a href={supportLink()} target="_blank" rel="noreferrer">
            WhatsApp {supportPhoneLabel}
          </a>
          {PRODUCT.supportEmail && <a href={`mailto:${PRODUCT.supportEmail}`}>{PRODUCT.supportEmail}</a>}
          <Link to="/termos#reembolso">Reembolso em 7 dias</Link>
          <a href={supportLink('Olá! Quero pedir o reembolso do Follow-up do Corretor. E-mail da compra: ')} target="_blank" rel="noreferrer">
            Pedir reembolso
          </a>
        </nav>
        <nav aria-label="Conta">
          <h2>Conta</h2>
          <Link to="/criar-conta">Criar minha conta</Link>
          <Link to="/entrar">Entrar</Link>
          <Link to="/demo">Demonstração</Link>
        </nav>
        <nav aria-label="Documentos">
          <h2>Documentos</h2>
          <Link to="/termos">Termos de uso</Link>
          <Link to="/privacidade">Privacidade</Link>
        </nav>
      </div>
      <p className="lp-wrap lp-foot-copy">
        © {year} {PRODUCT.brand}. Fotos de imóveis da demonstração: Pexels (licença livre).
      </p>
    </footer>
  )
}
