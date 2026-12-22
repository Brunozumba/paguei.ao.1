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
        className="bg-dotgrid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
      />

      <header className="relative mx-auto flex w-full max-w-5xl items-center px-4 py-5 sm:px-6">
        <Logo />
      </header>

      <main className="relative mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-4 py-14 text-center sm:px-6">
        <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
          <Compass className="size-7" strokeWidth={2.2} />
        </span>
        <p className="mt-6 text-xs font-semibold tracking-[0.2em] text-brand uppercase">
          Erro 404
        </p>
        <h1 className="mt-3 font-display text-5xl leading-[0.9] font-extrabold tracking-[-0.055em] text-balance text-ink sm:text-7xl">
          Esta página
          <br />
          <span className="text-brand">não existe.</span>
        </h1>
        <p className="mx-auto mt-5 max-w-md text-lg leading-relaxed text-pretty text-muted-foreground">
          O endereço pode ter mudado ou o link já não está disponível. Volta ao
          início e tenta outra vez.
        </p>

        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className={cn(
              buttonVariants({ size: 'lg' }),
              'h-12 rounded-full px-6 text-base font-semibold',
            )}
          >
            <ArrowLeft className="size-4" />
            Voltar ao início
          </Link>
          <Link
            href="/app"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'h-12 rounded-full px-6 text-base font-semibold',
            )}
          >
            Abrir o meu painel
          </Link>
        </div>
      </main>

      <footer className="relative px-4 py-6 text-center text-xs text-muted-foreground">
        Paguei · Feito para Angola
      </footer>
    </div>
  )
}
