import { Link } from 'react-router'
import { ImpulsigoLogo } from '@/components/ui/ImpulsigoLogo'
import { usePageTitle } from '@/hooks/usePageTitle'
import { PRIVACY, TERMS, type LegalDoc } from './legalTexts'

function Doc({ doc }: { doc: LegalDoc }) {
  usePageTitle(doc.title, 'Impulsigo')
  return (
    <main className="min-h-dvh bg-sand px-4 py-10">
      <article className="mx-auto max-w-3xl rounded-3xl bg-white p-6 shadow-card sm:p-10">
        <Link to="/inicio" reloadDocument aria-label="Impulsigo, início">
          <ImpulsigoLogo to="/inicio" subtitle="Presença digital para profissionais" />
        </Link>
        <h1 className="mt-6 font-display text-[30px] font-bold tracking-[-0.02em] text-navy-950">{doc.title}</h1>
        <p className="mt-1 text-[13.5px] text-slate">Última atualização: {doc.updated}</p>
        {doc.sections.map((s) => (
          <section key={s.heading} className="mt-7">
            <h2 className="font-display text-[19px] font-bold text-navy-950">{s.heading}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-2 text-[15.5px] leading-relaxed text-navy-950/85">
                {p}
              </p>
            ))}
          </section>
        ))}
      </article>
    </main>
  )
}

export function TermsPage() {
  return <Doc doc={TERMS} />
}

export function PlatformPrivacyPage() {
  return <Doc doc={PRIVACY} />
}
