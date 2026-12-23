import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const HOME_NAV = [
  { href: '#como-funciona', label: 'Como funciona' },
  { href: '#formas-de-pagar', label: 'Formas de pagar' },
  { href: '#vantagens', label: 'Vantagens' },
  { href: '/docs', label: 'Documentação' },
]

const PAGE_NAV = [
  { href: '/#como-funciona', label: 'Como funciona' },
  { href: '/#formas-de-pagar', label: 'Formas de pagar' },
  { href: '/#vantagens', label: 'Vantagens' },
  { href: '/docs', label: 'Documentação' },
]

export function SiteHeader({
  variant = 'home',
  cta,
}: {
  variant?: 'home' | 'page'
  cta?: React.ReactNode
} = {}) {
  const nav = variant === 'home' ? HOME_NAV : PAGE_NAV

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full px-3.5 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-surface hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          {cta ?? (
            <>
              <Link
                href="/entrar"
                className="inline-flex h-10 items-center rounded-full px-3.5 text-sm font-bold text-ink transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                Entrar
              </Link>
              <Link
                href="/criar-conta"
                className={cn(buttonVariants(), 'h-10 gap-1.5 px-4 text-sm font-bold')}
              >
                Começar agora
                <ArrowRight className="size-4" strokeWidth={2.5} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
