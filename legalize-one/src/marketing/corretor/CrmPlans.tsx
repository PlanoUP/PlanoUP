import { ArrowRight, Check } from 'lucide-react'
import { cn } from '@/utils/cn'
import { CRM_PLANS, SHOW_UPCOMING_CRM, brl } from '../offer'
import { Reveal, Soon } from '../primitives'

/** CRM vendido sozinho (sem site). Connect e Intelligence aparecem como "em breve", sem preço. */
export function CrmPlans() {
  return (
    <Reveal className="mt-14 rounded-[28px] bg-ipg-paper p-6 ring-1 ring-ipg-navy/8 sm:p-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <p className="text-[13px] font-bold tracking-[0.18em] text-ipg-blue uppercase">Só o CRM</p>
          <h3 className="mt-3 max-w-[22ch] font-display text-[28px] leading-[1.05] font-bold tracking-[-0.03em] text-ipg-navy sm:text-[36px]">
            Já tem site? Organize suas vendas com o CRM Impulsigo.
          </h3>
        </div>
        <p className="max-w-[24rem] text-[15px] leading-relaxed text-ipg-mute">Sem implantação. Crie sua conta, configure em minutos e a Impulsigo ativa depois da confirmação do pagamento.</p>
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {CRM_PLANS.filter((p) => p.available || SHOW_UPCOMING_CRM).map((p) => (
          <article key={p.id} className={cn('flex flex-col rounded-[22px] p-6', p.available ? 'bg-white ring-2 ring-ipg-blue/25' : 'bg-white/60 ring-1 ring-ipg-navy/8')}>
            <p className="flex items-center gap-2 text-[13px] font-bold tracking-[0.14em] text-ipg-navy uppercase">
              {p.name}
              {!p.available && <Soon />}
            </p>
            {p.available ? (
              <p className="mt-3 flex items-baseline gap-1.5">
                <span className="font-display text-[36px] leading-none font-bold tracking-[-0.04em] text-ipg-navy tabular-nums">{brl(p.monthly)}</span>
                <span className="text-[14px] text-ipg-mute">/mês</span>
              </p>
            ) : (
              <p className="mt-3 text-[15px] font-semibold text-ipg-mute">Em desenvolvimento</p>
            )}
            <p className="mt-2 text-[14.5px] text-ipg-mute">{p.pitch}</p>
            <ul className="mt-5 flex-1 space-y-2.5 text-[14.5px] text-ipg-navy">
              {p.items.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check className={cn('mt-0.5 size-4 shrink-0', p.available ? 'text-ipg-blue' : 'text-ipg-mute')} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            {p.available ? (
              <a
                href={`/cadastro?plano=${p.id}`}
                className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ipg-navy px-6 text-[15px] font-semibold text-white transition hover:bg-ipg-blue"
              >
                Criar minha conta
                <ArrowRight className="size-4" aria-hidden="true" />
              </a>
            ) : (
              <p className="mt-6 text-[13px] text-ipg-mute">Avisaremos quando estiver disponível. Nada é cobrado antes disso.</p>
            )}
          </article>
        ))}
      </div>
    </Reveal>
  )
}
