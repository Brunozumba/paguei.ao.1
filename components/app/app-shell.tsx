'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Code2,
  LayoutDashboard,
  Link2,
  ReceiptText,
  Settings,
  type LucideIcon,
} from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { LogoutButton } from '@/components/app/logout-button'
import { cn } from '@/lib/utils'

type NavItem = {
  href: string
  label: string
  shortLabel: string
  icon: LucideIcon
  exact?: boolean
}

const navItems: NavItem[] = [
  { href: '/app', label: 'Visão geral', shortLabel: 'Início', icon: LayoutDashboard, exact: true },
  { href: '/app/pagamentos', label: 'Pagamentos', shortLabel: 'Pagamentos', icon: ReceiptText },
  { href: '/app/cobrancas', label: 'Cobranças', shortLabel: 'Cobranças', icon: Link2 },
  {
    href: '/app/desenvolvedores',
    label: 'Desenvolvedores',
    shortLabel: 'API',
    icon: Code2,
  },
  { href: '/app/conta', label: 'Conta', shortLabel: 'Conta', icon: Settings },
]

function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href
  return pathname === item.href || pathname.startsWith(`${item.href}/`)
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'P'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function AppShell({
  user,
  children,
}: {
  user: { name: string; email: string; business: string }
  children: React.ReactNode
}) {
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#conteudo"
        className="sr-only rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-surface focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Saltar para o conteúdo
      </a>

      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex items-center justify-between px-5 pt-6 pb-5">
          <Logo href="/app" invert />
          <span className="rounded-md border border-sidebar-border px-2 py-0.5 font-mono text-[0.6rem] tracking-[0.14em] text-sidebar-foreground/60 uppercase">
            Live
          </span>
        </div>

        <nav aria-label="Navegação da plataforma" className="flex-1 px-3 py-3">
          <p className="px-3 pb-2 font-mono text-[0.62rem] tracking-[0.16em] text-sidebar-foreground/40 uppercase">
            Plataforma
          </p>
          <ul className="flex flex-col gap-0.5">
            {navItems.map((item) => {
              const active = isActive(pathname, item)
              const Icon = item.icon
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:ring-3 focus-visible:ring-sidebar-ring/50 focus-visible:outline-none',
                      active
                        ? 'bg-sidebar-primary font-semibold text-sidebar-primary-foreground'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                    )}
                  >
                    <Icon className="size-[18px]" strokeWidth={active ? 2.3 : 2} />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="px-3">
          <div className="rounded-xl border border-sidebar-border bg-sidebar-accent p-3.5">
            <p className="flex items-center gap-2 font-mono text-[0.62rem] tracking-[0.14em] text-sidebar-foreground/80 uppercase">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-money" />
              Liquidação imediata
            </p>
            <p className="mt-2 text-xs leading-relaxed text-sidebar-foreground/60">
              Cada pagamento confirmado é transferido para a sua conta bancária através da MoMenu.
              O Paguei não retém saldo.
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 border-t border-sidebar-border px-5 py-4">
          <span
            aria-hidden="true"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-xs font-bold text-sidebar-primary-foreground"
          >
            {initials(user.business || user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-sidebar-foreground">
              {user.business}
            </p>
            <p className="truncate text-xs text-sidebar-foreground/55">{user.email}</p>
          </div>
          <LogoutButton
            compact
            className="text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          />
        </div>
      </aside>

      <div className="min-h-screen lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6 lg:hidden">
          <Logo href="/app" />
          <Link
            href="/app/conta"
            aria-label="Abrir a minha conta"
            className="inline-flex size-9 items-center justify-center rounded-lg bg-ink text-xs font-bold text-paper focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {initials(user.business || user.name)}
          </Link>
        </header>

        <main
          id="conteudo"
          className="mx-auto w-full max-w-6xl px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-9 lg:pb-14"
        >
          {children}
        </main>
      </div>

      <nav
        aria-label="Navegação rápida"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1">
          {navItems.map((item) => {
            const active = isActive(pathname, item)
            const Icon = item.icon
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex flex-col items-center gap-1 rounded-lg px-0.5 py-2 text-[0.62rem] font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                    active ? 'text-brand' : 'text-muted-foreground hover:text-ink',
                  )}
                >
                  <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
                  {item.shortLabel}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
