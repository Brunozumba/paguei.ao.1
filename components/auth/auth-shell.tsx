import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { CircularStamp } from '@/components/brand/stamp'
import { Logo } from '@/components/brand/logo'

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[1fr_0.92fr]">
      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" />
            Voltar ao site
          </Link>
        </div>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          {children}
        </main>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Pagamentos com Multicaixa Express e referência bancária, através da
          MoMenu.
        </p>
      </div>

      <aside
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-ink text-surface lg:block"
      >
        <div className="bg-dotgrid-light absolute inset-0 opacity-30" />
        <div className="relative flex h-full flex-col justify-between gap-10 p-10 xl:p-12">
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-2 rounded-[2rem] bg-brand" />
            <div className="relative aspect-[4/5] -rotate-1 overflow-hidden rounded-[2rem] border-4 border-surface bg-muted">
              <Image
                src="/images/paguei-cover.png"
                alt=""
                fill
                sizes="(min-width: 1024px) 420px, 100vw"
                className="object-cover"
              />
            </div>

            <div className="absolute -top-6 -right-5 size-24">
              <CircularStamp idSuffix="auth" className="size-full" />
            </div>

            <div className="absolute -bottom-6 -left-5 w-[232px] -rotate-2 rounded-2xl border border-ink/10 bg-surface p-4 text-ink shadow-2xl">
              <p className="text-[0.65rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                Recebido via link
              </p>
              <p className="mt-1 font-display text-2xl leading-none font-extrabold tracking-[-0.04em]">
                + Kz 35.000,00
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Oficina Ngola · agora mesmo
              </p>
            </div>
          </div>

          <div>
            <p className="font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.045em] text-balance xl:text-5xl">
              Pago feito.
              <br />
              <span className="text-gold">Vida a andar.</span>
            </p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-surface/65">
              Links de pagamento, split automático e extrato em tempo real — num só
              lugar, em Kwanzas.
            </p>
          </div>
        </div>
      </aside>
    </div>
  )
}
