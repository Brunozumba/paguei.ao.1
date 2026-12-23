import Link from 'next/link'
import { ArrowRight, IdCard, Landmark, UserRoundCheck } from 'lucide-react'
import { Arrow3D } from '@/components/landing/arrow-3d'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const STEPS = [
  {
    number: '1',
    icon: UserRoundCheck,
    title: 'Cria a tua conta',
    body: 'Nome, email e palavra-passe. Leva menos de um minuto e não precisas de cartão de crédito.',
    badge: 'bg-brand text-brand-foreground',
  },
  {
    number: '2',
    icon: IdCard,
    title: 'Liga a tua conta bancária',
    body: 'Adiciona o IBAN e o teu BI ou NIF válido. Sem empresa, sem papelada e sem esperar por aprovação.',
    badge: 'bg-sun text-ink',
  },
  {
    number: '3',
    icon: Landmark,
    title: 'Começa a receber',
    body: 'Partilha um link de pagamento ou cria uma cobrança. O dinheiro cai direto na tua conta bancária.',
    badge: 'bg-money text-money-foreground',
  },
]

export function HowItWorks() {
  return (
    <section
      id="como-funciona"
      className="scroll-mt-20 border-b border-border py-16 sm:py-24"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className="label-mono text-brand">Como funciona</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-4xl">
            Tão simples como 1, 2, 3.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-pretty text-muted-foreground">
            Do registo ao primeiro pagamento em cerca de dois minutos.
          </p>
        </div>

        <ol className="mt-12 grid gap-8 lg:grid-cols-3 lg:gap-10">
          {STEPS.map((step, index) => (
            <li
              key={step.number}
              className="relative flex flex-col rounded-[1.75rem] border border-border bg-surface p-6 shadow-[0_18px_40px_-32px_rgba(20,22,28,0.5)] sm:p-7"
            >
              <div className="flex items-center justify-between">
                <span
                  className={cn(
                    'inline-flex size-12 items-center justify-center rounded-2xl font-display text-xl font-extrabold',
                    step.badge,
                  )}
                >
                  {step.number}
                </span>
                <step.icon className="size-8 text-muted-foreground/40" aria-hidden="true" />
              </div>
              <h3 className="mt-5 font-display text-xl font-extrabold tracking-[-0.025em] text-ink">
                {step.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.body}</p>

              {index < STEPS.length - 1 && (
                <Arrow3D className="animate-arrow absolute top-1/2 -right-[3.1rem] z-10 hidden w-12 -translate-y-1/2 lg:block" />
              )}
              {index < STEPS.length - 1 && (
                <div className="flex justify-center pt-4 lg:hidden">
                  <Arrow3D className="h-9 w-12 rotate-90" />
                </div>
              )}
            </li>
          ))}
        </ol>

        <div className="mt-10 flex flex-col items-center gap-3 text-center">
          <Link
            href="/criar-conta"
            className={cn(
              buttonVariants(),
              'h-14 gap-2 rounded-full bg-brand px-6 text-base font-bold text-brand-foreground shadow-[0_6px_0_0_var(--brand-strong)] transition-all hover:bg-brand active:translate-y-[4px] active:shadow-[0_2px_0_0_var(--brand-strong)]',
            )}
          >
            Criar conta em 2 minutos
            <ArrowRight className="size-5" strokeWidth={2.5} />
          </Link>
          <p className="text-xs text-muted-foreground">
            Grátis para começar · sem mensalidade · só 2% por pagamento confirmado
          </p>
        </div>
      </div>
    </section>
  )
}
