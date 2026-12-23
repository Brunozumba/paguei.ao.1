import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'

const GUARANTEES = ['Sem empresa', 'Sem mensalidade', 'Só 2% por venda']

export function CtaSection() {
  return (
    <section className="py-16 sm:py-20">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-brand px-6 py-12 text-brand-foreground sm:px-12 sm:py-16">
          <div aria-hidden="true" className="bg-dotgrid-light absolute inset-0 opacity-40" />
          <div className="relative grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-center">
            <div>
              <p className="label-mono text-brand-foreground/90">Começa agora</p>
              <h2 className="mt-3 font-display text-3xl leading-[1.02] font-extrabold tracking-[-0.04em] text-balance sm:text-5xl">
                Pronto para receber o teu primeiro pagamento?
              </h2>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-brand-foreground sm:text-lg">
                Em 2 minutos tens tudo pronto. Só precisas de conta bancária, IBAN e BI ou NIF
                válido.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/criar-conta"
                  className="inline-flex h-14 items-center gap-2 rounded-full bg-surface px-6 text-base font-bold text-ink shadow-[0_6px_0_0_rgba(20,22,28,0.35)] transition-transform active:translate-y-[4px] active:shadow-none"
                >
                  Criar conta grátis
                  <ArrowRight className="size-5" strokeWidth={2.5} aria-hidden="true" />
                </Link>
                <Link
                  href="/entrar"
                  className="inline-flex h-14 items-center rounded-full border-2 border-brand-foreground/50 px-6 text-base font-semibold text-brand-foreground transition-colors hover:bg-brand-foreground/10"
                >
                  Já tenho conta
                </Link>
              </div>

              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-brand-foreground">
                {GUARANTEES.map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="hidden justify-center lg:flex">
              <div className="animate-wiggle flex size-44 rotate-6 flex-col items-center justify-center rounded-full border-4 border-ink bg-sun text-ink shadow-[0_10px_0_0_var(--ink)]">
                <span className="font-display text-5xl leading-none font-extrabold">2 min</span>
                <span className="mt-1 text-xs font-bold tracking-wide uppercase">para começar</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
