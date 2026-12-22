import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export function SiteHeader({ isAuthed }: { isAuthed: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-18">
        <Logo />

        <nav aria-label="Navegação principal" className="hidden items-center gap-7 md:flex">
          <Link
            href="#como-funciona"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-ink"
          >
            Como funciona
          </Link>
          <Link
            href="#funcionalidades"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-ink"
          >
            Funcionalidades
          </Link>
          <Link
            href="#para-quem"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-ink"
          >
            Para quem é
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {isAuthed ? (
            <Link
              href="/app"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'h-10 gap-1.5 rounded-full px-4 text-sm font-semibold',
              )}
            >
              Abrir painel
              <ArrowUpRight className="size-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/entrar"
                className="inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold text-ink transition-colors hover:bg-ink/5"
              >
                Entrar
              </Link>
              <Link
                href="/criar-conta"
                className={cn(
                  buttonVariants({ size: 'lg' }),
                  'h-10 rounded-full px-4 text-sm font-semibold',
                )}
              >
                Criar conta
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
