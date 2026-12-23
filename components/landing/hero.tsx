import Link from 'next/link'
import { ArrowDown, ArrowRight, Check, Hash, IdCard, Landmark } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const REQUIREMENTS = [
  { icon: Landmark, label: 'Conta bancária' },
  { icon: Hash, label: 'IBAN' },
  { icon: IdCard, label: 'BI ou NIF' },
]

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div aria-hidden="true" className="bg-dotgrid pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative mx-auto grid w-full max-w-6xl gap-12 px-4 pt-10 pb-14 sm:px-6 sm:pt-14 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-8 lg:pt-16 lg:pb-20">
        <div className="reveal">
          <p className="inline-flex flex-wrap items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold tracking-tight text-muted-foreground shadow-sm">
            <span aria-hidden="true" className="relative flex size-2">
              <span className="animate-ping-ring absolute inline-flex size-2 rounded-full bg-money" />
              <span className="relative inline-flex size-2 rounded-full bg-money" />
            </span>
            Pagamentos em Angola
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span className="text-ink">sem empresa, sem burocracia</span>
          </p>

          <h1 className="mt-6 font-display text-[2.6rem] leading-[0.98] font-extrabold tracking-[-0.045em] text-balance text-ink sm:text-6xl lg:text-[4.1rem]">
            Recebe pagamentos em Kwanzas em{' '}
            <span className="relative inline-block whitespace-nowrap">
              <span
                aria-hidden="true"
                className="absolute inset-x-[-0.06em] bottom-[0.05em] z-0 h-[0.42em] -rotate-1 rounded-md bg-sun"
              />
              <span className="relative z-10">2 minutos</span>
            </span>
            .
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
            Cria a tua conta, liga o teu IBAN e começa a cobrar por Multicaixa Express ou referência
            bancária. Sem empresa, sem papelada e sem esperar por aprovação — o dinheiro cai direto
            na tua conta.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/criar-conta"
              className={cn(
                buttonVariants(),
                'h-14 gap-2 rounded-full bg-brand px-6 text-base font-bold text-brand-foreground shadow-[0_6px_0_0_var(--brand-strong)] transition-all hover:bg-brand active:translate-y-[4px] active:shadow-[0_2px_0_0_var(--brand-strong)]',
              )}
            >
              Criar conta grátis
              <ArrowRight className="size-5" strokeWidth={2.5} />
            </Link>
            <Link
              href="#como-funciona"
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-14 gap-2 rounded-full border-ink/15 bg-surface px-6 text-base font-semibold text-ink shadow-[0_6px_0_0_var(--border)] active:translate-y-[4px] active:shadow-none',
              )}
            >
              Ver como funciona
              <ArrowDown className="size-4" />
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className="text-sm font-medium text-muted-foreground">Só precisas de:</span>
            <ul className="flex flex-wrap items-center gap-2">
              {REQUIREMENTS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink"
                >
                  <Icon className="size-4 text-brand" aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="reveal reveal-2 relative mx-auto w-full max-w-[540px]">
          <div className="relative aspect-square overflow-hidden rounded-[2.25rem] border border-border bg-stage shadow-[0_36px_70px_-38px_rgba(20,22,28,0.45)]">
            <img
              src="/images/hero-3d.webp"
              srcSet="/images/hero-3d-sm.webp 560w, /images/hero-3d.webp 900w"
              sizes="(min-width: 1024px) 470px, (min-width: 640px) 540px, 92vw"
              width={900}
              height={900}
              alt="Telemóvel a confirmar um pagamento, com moedas a caminho de um cartão bancário e de um banco"
              fetchPriority="high"
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="animate-float absolute -top-3 -left-1 flex items-center gap-2.5 rounded-2xl border border-border bg-surface px-3.5 py-2.5 shadow-[0_16px_30px_-16px_rgba(20,22,28,0.45)] sm:-left-5">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-money-soft text-money">
              <Check className="size-4" strokeWidth={3} aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-[0.68rem] font-medium text-muted-foreground">
                Pagamento recebido
              </span>
              <span className="block text-sm font-bold text-ink">Kz 15.000,00</span>
            </span>
          </div>

          <div className="animate-float-delayed absolute -right-1 -bottom-3 flex items-center gap-2.5 rounded-2xl border border-border bg-ink px-3.5 py-2.5 text-paper shadow-[0_16px_30px_-16px_rgba(20,22,28,0.55)] sm:-right-5">
            <span className="inline-flex size-8 items-center justify-center rounded-full bg-paper/10 text-sun">
              <Landmark className="size-4" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-[0.68rem] font-medium text-paper/70">
                Liquidação imediata
              </span>
              <span className="block text-sm font-bold text-paper">Direto na tua conta</span>
            </span>
          </div>

          <div className="animate-wiggle absolute top-4 -right-2 flex size-20 rotate-6 flex-col items-center justify-center rounded-full border-2 border-ink bg-sun text-ink shadow-[0_6px_0_0_var(--ink)] sm:-right-4 sm:size-24">
            <span className="font-display text-2xl leading-none font-extrabold sm:text-3xl">
              2 min
            </span>
            <span className="mt-0.5 text-[0.6rem] font-semibold tracking-wide uppercase">
              para começar
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
