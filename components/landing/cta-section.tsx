import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function CtaSection({ isAuthed }: { isAuthed: boolean }) {
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-ink px-6 py-10 text-surface sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div aria-hidden="true" className="bg-dotgrid-light absolute inset-0 opacity-30" />

          <div className="relative grid items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
            <div>
              <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-gold uppercase">
                <span aria-hidden="true" className="size-2 rotate-45 bg-gold" />
                Aberto para todos
              </p>
              <h2 className="mt-4 font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.045em] text-balance sm:text-5xl lg:text-[3.6rem]">
                A próxima coisa que vendes, cobra com Paguei.
              </h2>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-pretty text-surface/70">
                Cria a tua conta em segundos, indica o teu IBAN e começa a
                cobrar com links. O cliente paga com Multicaixa Express ou
                referência e o dinheiro cai direto na tua conta.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {isAuthed ? (
                  <Link
                    href="/app"
                    className={cn(
                      buttonVariants({ size: 'lg' }),
                      'h-12 gap-2 rounded-full px-6 text-base font-semibold',
                    )}
                  >
                    Abrir o meu painel
                    <ArrowUpRight className="size-5" />
                  </Link>
                ) : (
                  <>
                    <Link
                      href="/criar-conta"
                      className={cn(
                        buttonVariants({ size: 'lg' }),
                        'h-12 gap-2 rounded-full px-6 text-base font-semibold',
                      )}
                    >
                      Criar conta grátis
                      <ArrowUpRight className="size-5" />
                    </Link>
                    <Link
                      href="/entrar"
                      className={cn(
                        buttonVariants({ variant: 'outline', size: 'lg' }),
                        'h-12 rounded-full border-surface/25 bg-transparent px-6 text-base font-semibold text-surface hover:bg-surface/10 hover:text-surface',
                      )}
                    >
                      Já tenho conta
                    </Link>
                  </>
                )}
              </div>
            </div>

            <div aria-hidden="true" className="relative mx-auto w-full max-w-[300px] lg:justify-self-end">
              <div className="rotate-[2.5deg] rounded-[1.6rem] bg-surface p-5 text-ink shadow-[0_34px_60px_-24px_rgba(0,0,0,0.7)]">
                <div className="flex items-center justify-between">
                  <Logo href={null} markClassName="size-8 text-lg" wordmarkClassName="text-xl" />
                  <span className="rounded-full border border-ink/15 px-2 py-0.5 text-[0.6rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                    Recibo
                  </span>
                </div>

                <div className="mt-7">
                  <p className="text-[0.65rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                    Pagamento confirmado
                  </p>
                  <p className="mt-1 font-display text-[2.1rem] leading-none font-extrabold tracking-[-0.045em]">
                    Kz 25.000,00
                  </p>
                </div>

                <div className="mt-6 space-y-2.5 border-t border-dashed border-border pt-5 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Para</span>
                    <span className="font-semibold">Loja da Maianga</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Via</span>
                    <span className="font-semibold">Link de pagamento</span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-muted-foreground">Referência</span>
                    <span className="font-mono text-xs font-semibold">PAG-7F3A9C21</span>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-dashed border-border pt-4">
                  <span className="font-display text-sm font-extrabold tracking-[-0.02em]">
                    Pago. Próximo.
                  </span>
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-brand text-brand-foreground">
                    <svg
                      viewBox="0 0 24 24"
                      className="size-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                </div>
              </div>

              <div className="absolute -right-5 -bottom-5 -rotate-[11deg] rounded-xl border-[3px] border-brand bg-surface px-3.5 py-1.5 font-display text-lg font-extrabold tracking-[0.14em] text-brand uppercase shadow-lg">
                Pago
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
