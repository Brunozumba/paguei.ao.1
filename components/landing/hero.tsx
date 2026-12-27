import Image from 'next/image'
import Link from 'next/link'
import { ArrowDownLeft, ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { CircularStamp } from '@/components/brand/stamp'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const highlights = ['Multicaixa Express', 'Referência bancária', 'Dinheiro direto no teu IBAN']

export function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="bg-dotgrid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_left,black,transparent_65%)]"
      />

      <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1.04fr_0.96fr] lg:gap-10 lg:pt-18 lg:pb-28">
        <div className="reveal">
          <p className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-surface/70 px-3.5 py-1.5 text-xs font-semibold tracking-[0.02em] text-ink">
            <span aria-hidden="true" className="size-2 rounded-full bg-brand" />
            Pagamentos para quem vende em Angola
          </p>

          <h1 className="mt-6 font-display text-[3.35rem] leading-[0.9] font-extrabold tracking-[-0.055em] text-balance text-ink sm:text-7xl lg:text-[5.1rem]">
            <span className="block">Pago feito.</span>
            <span className="block text-brand">Vida a andar.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl">
            O Paguei é a forma mais simples de cobrar em Angola: crias um link,
            o cliente paga com Multicaixa Express ou referência e o dinheiro cai
            direto na tua conta bancária. Sem carteira, sem espera — do Kilamba
            à Maianga.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/criar-conta"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'h-12 gap-2 rounded-full px-6 text-base font-semibold shadow-[0_14px_30px_-14px_color-mix(in_oklch,var(--brand),black_35%)]',
              )}
            >
              Criar conta grátis
              <ArrowUpRight className="size-5" />
            </Link>
            <Link
              href="/entrar"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'h-12 gap-2 rounded-full border-ink/20 bg-transparent px-6 text-base font-semibold hover:bg-surface',
              )}
            >
              Já tenho conta
              <ArrowRight className="size-4" />
            </Link>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            O cliente paga sem conta, com{' '}
            <strong className="font-semibold text-ink">Multicaixa Express</strong> ou
            referência bancária. A MoMenu retém 2% e o Paguei 2% por pagamento.
          </p>

          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5">
            {highlights.map((item) => (
              <li key={item} className="inline-flex items-center gap-2 text-sm font-medium text-ink/80">
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-gold">
                  <Check className="size-3 text-gold-foreground" strokeWidth={3} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="reveal reveal-2 relative mx-auto w-full max-w-[470px] lg:max-w-[520px]">
          <div
            aria-hidden="true"
            className="absolute inset-x-6 top-8 -bottom-4 rotate-[3.5deg] rounded-[2.5rem] bg-brand"
          />

          <figure className="relative aspect-[4/5] -rotate-[1.5deg] overflow-hidden rounded-[2.25rem] border-[5px] border-surface bg-muted shadow-[0_34px_70px_-28px_rgba(17,22,27,0.55)]">
            <Image
              src="/images/paguei-cover.png"
              alt="Empreendedora angolana na sua loja de tecidos, em Luanda, a olhar para o telemóvel."
              fill
              priority
              sizes="(min-width: 1024px) 500px, (min-width: 640px) 460px, 92vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-linear-to-t from-ink/55 via-transparent to-transparent"
            />
            <figcaption className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3">
              <span className="rounded-full bg-ink/75 px-3 py-1.5 text-xs font-medium text-surface backdrop-blur-sm">
                Maianga, Luanda
              </span>
              <span className="rounded-full bg-gold px-3 py-1.5 font-display text-xs font-extrabold tracking-wide text-gold-foreground">
                @paguei
              </span>
            </figcaption>
          </figure>

          <div className="absolute -top-6 -right-3 size-28 sm:-top-8 sm:-right-6 sm:size-34">
            <CircularStamp idSuffix="hero" className="size-full" />
          </div>

          <div
            aria-hidden="true"
            className="animate-float absolute -bottom-6 -left-2 w-[260px] rounded-2xl border border-ink/10 bg-surface p-4 shadow-[0_26px_48px_-18px_rgba(17,22,27,0.5)] sm:-left-8 sm:w-[282px]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                Recebido hoje
              </span>
              <span className="rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-gold-foreground">
                AOA
              </span>
            </div>
            <p className="mt-1.5 font-display text-[1.85rem] leading-none font-extrabold tracking-[-0.04em] text-ink">
              Kz 248.500,00
            </p>
            <div className="mt-3 flex items-center gap-2.5 border-t border-dashed border-border pt-3">
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-gold text-gold-foreground">
                <ArrowDownLeft className="size-4" strokeWidth={2.5} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink">Loja da Dona Rosa</p>
                <p className="text-[11px] text-muted-foreground">Multicaixa Express · no IBAN</p>
              </div>
              <p className="font-display text-sm font-bold whitespace-nowrap text-ink">
                + Kz 8.160
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
