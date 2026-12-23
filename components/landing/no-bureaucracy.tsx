import Link from 'next/link'
import { ArrowRight, Ban, Check, Clock, Hash, IdCard, Landmark } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const NEEDS = [
  {
    icon: Landmark,
    title: 'Conta bancária',
    hint: 'A tua conta em qualquer banco angolano, em teu nome.',
    tone: 'bg-brand-soft text-brand',
  },
  {
    icon: Hash,
    title: 'IBAN',
    hint: 'É para lá que vai o dinheiro de cada venda.',
    tone: 'bg-sun-soft text-ink',
  },
  {
    icon: IdCard,
    title: 'BI ou NIF válido',
    hint: 'Para confirmar quem és e emitir faturas.',
    tone: 'bg-money-soft text-money',
  },
]

const NOT_NEEDED = [
  'Empresa constituída',
  'Alvará ou licença',
  'Esperar por aprovação',
  'Mensalidade ou taxa de adesão',
]

export function NoBureaucracy() {
  return (
    <section id="sem-burocracia" className="scroll-mt-20 border-b border-border py-16 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl gap-14 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-12">
        <div>
          <p className="label-mono text-brand">Sem burocracia</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.02]">
            Não precisas de empresa para começar a receber.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground">
            Esquece contratos, alvarás e salas de espera. Em cerca de 2 minutos ficas pronto a
            cobrar — só precisas de três coisas simples:
          </p>

          <ul className="mt-7 grid gap-3">
            {NEEDS.map(({ icon: Icon, title, hint, tone }) => (
              <li
                key={title}
                className="flex items-start gap-4 rounded-2xl border border-border bg-surface p-4 shadow-[0_10px_24px_-20px_rgba(20,22,28,0.4)]"
              >
                <span
                  className={cn(
                    'inline-flex size-11 shrink-0 items-center justify-center rounded-xl',
                    tone,
                  )}
                >
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span>
                  <span className="flex items-center gap-2 text-base font-bold text-ink">
                    {title}
                    <Check className="size-4 text-money" strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                    {hint}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2">
            {NOT_NEEDED.map((item) => (
              <li key={item} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <Ban className="size-4 shrink-0 text-brand" aria-hidden="true" />
                <span className="line-through decoration-brand/50">{item}</span>
              </li>
            ))}
          </ul>

          <div className="mt-8">
            <Link
              href="/criar-conta"
              className={cn(
                buttonVariants(),
                'h-14 gap-2 rounded-full bg-brand px-6 text-base font-bold text-brand-foreground shadow-[0_6px_0_0_var(--brand-strong)] transition-all hover:bg-brand active:translate-y-[4px] active:shadow-[0_2px_0_0_var(--brand-strong)]',
              )}
            >
              Começar em 2 minutos
              <ArrowRight className="size-5" strokeWidth={2.5} />
            </Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[500px] pb-6">
          <div className="relative aspect-square overflow-hidden rounded-[2.25rem] border border-border bg-stage shadow-[0_36px_70px_-40px_rgba(20,22,28,0.45)]">
            <img
              src="/images/onboarding-3d.webp"
              srcSet="/images/onboarding-3d-sm.webp 560w, /images/onboarding-3d.webp 900w"
              sizes="(min-width: 1024px) 440px, (min-width: 640px) 500px, 92vw"
              width={900}
              height={900}
              alt="Cartão de identidade, cartão bancário e cronómetro em 3D a ilustrar um registo rápido"
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="animate-float absolute -top-4 -right-1 inline-flex items-center gap-2 rounded-full border-2 border-ink bg-sun px-4 py-2 font-display text-base font-extrabold text-ink shadow-[0_5px_0_0_var(--ink)] sm:-right-4">
            <Clock className="size-4" aria-hidden="true" />
            Pronto em 2 minutos
          </div>

          <div className="absolute -bottom-2 left-1 w-[min(19rem,calc(100%-1.5rem))] rounded-2xl border border-border bg-surface p-4 shadow-[0_20px_40px_-24px_rgba(20,22,28,0.5)] sm:-left-4">
            <p className="flex items-center gap-2 text-[0.68rem] font-semibold tracking-wide text-muted-foreground uppercase">
              <span aria-hidden="true" className="relative flex size-2">
                <span className="animate-ping-ring absolute inline-flex size-2 rounded-full bg-money" />
                <span className="relative inline-flex size-2 rounded-full bg-money" />
              </span>
              Checklist de entrada
            </p>
            <ul className="mt-3 grid gap-2">
              {['Conta criada', 'IBAN ligado', 'BI ou NIF confirmado'].map((item) => (
                <li
                  key={item}
                  className="flex items-center justify-between gap-3 text-sm font-medium text-ink"
                >
                  {item}
                  <span className="inline-flex size-5 items-center justify-center rounded-full bg-money-soft text-money">
                    <Check className="size-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
