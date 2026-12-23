import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const POINTS = [
  'Recebe por Multicaixa Express ou referência bancária.',
  'Partilha um link de pagamento no WhatsApp em segundos.',
  'Acompanha tudo num painel simples, no telemóvel ou no computador.',
]

export function ForWho() {
  return (
    <section className="overflow-hidden border-b border-border py-16 sm:py-24">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="relative mx-auto w-full max-w-md">
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-3 translate-y-3 -rotate-2 rounded-[2.25rem] border-2 border-ink bg-sun"
          />
          <div className="relative overflow-hidden rounded-[2.25rem] border border-border shadow-[0_36px_70px_-40px_rgba(20,22,28,0.5)]">
            <img
              src="/images/paguei-cover.webp"
              srcSet="/images/paguei-cover-sm.webp 560w, /images/paguei-cover.webp 900w"
              sizes="(min-width: 1024px) 420px, (min-width: 640px) 460px, 88vw"
              width={885}
              height={1106}
              alt="Comerciante angolana numa loja de tecidos a segurar o telemóvel"
              loading="lazy"
              decoding="async"
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          <div className="animate-float absolute -right-2 -bottom-5 rounded-2xl border border-border bg-surface px-4 py-3 shadow-[0_20px_40px_-22px_rgba(20,22,28,0.5)] sm:-right-6">
            <p className="text-[0.68rem] font-medium text-muted-foreground">Pagamento recebido</p>
            <p className="font-display text-lg font-extrabold text-ink">+ Kz 25.000</p>
          </div>
        </div>

        <div>
          <p className="label-mono text-brand">Para quem vende</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.02]">
            Feito para o teu negócio, seja qual for.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground">
            Lojas, prestadores de serviço, freelancers, restaurantes ou negócios de bairro: se vendes
            e queres receber sem complicações, o Paguei foi pensado para ti.
          </p>

          <ul className="mt-7 grid gap-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-start gap-3 text-base text-ink">
                <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-money-soft text-money">
                  <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                </span>
                {point}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              href="/criar-conta"
              className={cn(
                buttonVariants(),
                'h-14 gap-2 rounded-full bg-brand px-6 text-base font-bold text-brand-foreground shadow-[0_6px_0_0_var(--brand-strong)] transition-all hover:bg-brand active:translate-y-[4px] active:shadow-[0_2px_0_0_var(--brand-strong)]',
              )}
            >
              Começar agora
              <ArrowRight className="size-5" strokeWidth={2.5} />
            </Link>
            <p className="text-sm text-muted-foreground">
              Sem empresa · sem burocracia
              <br />
              Pronto em 2 minutos
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
