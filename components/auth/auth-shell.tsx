import Link from 'next/link'
import { ArrowLeft, Check, Hash, IdCard, Landmark, Smartphone } from 'lucide-react'
import { Logo } from '@/components/brand/logo'

const NEEDS = [
  { icon: Landmark, label: 'Conta bancária' },
  { icon: Hash, label: 'IBAN' },
  { icon: IdCard, label: 'BI ou NIF válido' },
]

const STEPS = [
  'Cria a conta em 2 minutos e sem burocracia',
  'A chave de API é gerada automaticamente',
  'Recebe por Multicaixa Express ou referência bancária',
]

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div aria-hidden="true" className="bg-dotgrid pointer-events-none absolute inset-0 opacity-40" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6">
        <header className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-surface hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Voltar ao site
          </Link>
        </header>

        <main className="grid flex-1 items-center gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:gap-14 lg:py-10">
          <div className="mx-auto w-full max-w-md">{children}</div>

          <aside
            aria-hidden="true"
            className="relative hidden overflow-hidden rounded-[2rem] border-2 border-ink bg-ink p-8 text-paper shadow-[0_8px_0_0_var(--ink)] lg:block xl:p-10"
          >
            <div className="bg-blueprint-dark absolute inset-0 opacity-60" />
            <div className="relative flex h-full flex-col justify-between gap-8">
              <div>
                <span className="sticker px-3.5 py-1.5 text-sm">2 minutos</span>
                <p className="mt-6 font-display text-4xl leading-[0.98] font-extrabold tracking-[-0.045em] text-balance text-paper xl:text-[2.75rem]">
                  Recebe em Kwanzas.{' '}
                  <span className="text-sun">Sem burocracia.</span>
                </p>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-paper/70">
                  Não precisas de empresa constituída nem alvará. Só de conta bancária, IBAN e BI ou
                  NIF válido.
                </p>

                <ul className="mt-6 flex flex-col gap-2.5">
                  {NEEDS.map(({ icon: Icon, label }) => (
                    <li
                      key={label}
                      className="inline-flex w-fit items-center gap-2.5 rounded-full border border-paper/15 bg-paper/[0.06] px-3.5 py-2 text-sm font-semibold text-paper"
                    >
                      <Icon className="size-4 text-sun" />
                      {label}
                      <Check className="size-4 text-money" strokeWidth={3} />
                    </li>
                  ))}
                </ul>
              </div>

              <ul className="flex flex-col gap-3 border-t border-paper/10 pt-6">
                {STEPS.map((step) => (
                  <li key={step} className="flex items-start gap-2.5 text-sm leading-relaxed text-paper/80">
                    <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                    {step}
                  </li>
                ))}
              </ul>

              <div className="flex items-center gap-2 rounded-2xl border border-paper/12 bg-paper/[0.05] px-4 py-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-sun text-ink">
                  <Smartphone className="size-4" />
                </span>
                <p className="text-xs leading-relaxed text-paper/70">
                  Multicaixa Express e referência bancária, com liquidação imediata na tua conta.
                </p>
              </div>
            </div>
          </aside>
        </main>

        <footer className="border-t border-border pt-4 pb-1">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Pagamentos em Kwanzas com Multicaixa Express e referência bancária através da MoMenu.
          </p>
        </footer>
      </div>
    </div>
  )
}
