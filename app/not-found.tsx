import Link from 'next/link'
import { ArrowLeft, Compass } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function NotFound() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="bg-blueprint pointer-events-none absolute inset-0 opacity-70"
      />

      <header className="relative mx-auto flex w-full max-w-5xl items-center px-4 py-5 sm:px-6">
        <Logo />
      </header>

      <main className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-14 text-center sm:px-6">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-ink text-paper">
          <Compass className="size-7" strokeWidth={2} />
        </span>
        <p className="mt-6 font-mono text-[0.68rem] tracking-[0.2em] text-brand uppercase">Erro 404</p>
        <h1 className="mt-3 text-5xl leading-[0.95] font-semibold tracking-[-0.05em] text-balance text-ink sm:text-6xl">
          Esta página
          <br />
          <span className="text-brand">não existe.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-pretty text-muted-foreground">
          O endereço pode ter mudado ou o link já não está disponível. Volta ao início ou abre o teu
          painel.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className={cn(buttonVariants(), 'h-12 gap-2 rounded-xl px-6 text-base font-semibold')}
          >
            <ArrowLeft className="size-4" />
            Voltar ao início
          </Link>
          <Link
            href="/app"
            className={cn(
              buttonVariants({ variant: 'outline' }),
              'h-12 rounded-xl bg-surface px-6 text-base font-semibold',
            )}
          >
            Abrir o meu painel
          </Link>
        </div>
      </main>

      <footer className="relative px-4 py-6 text-center font-mono text-xs text-muted-foreground">
        Paguei · Infraestrutura de pagamentos para Angola
      </footer>
    </div>
  )
}
