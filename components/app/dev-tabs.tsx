'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

const TABS = [
  { href: '/app/desenvolvedores', label: 'Chaves & API', exact: true },
  { href: '/app/desenvolvedores/webhooks', label: 'Webhooks', exact: false },
  { href: '/app/desenvolvedores/consumo', label: 'Consumo', exact: false },
]

export function DevTabs() {
  const pathname = usePathname()
  return (
    <nav
      aria-label="Secções de desenvolvedor"
      className="flex w-fit max-w-full flex-wrap gap-1 rounded-full border border-border bg-surface p-1"
    >
      {TABS.map((tab) => {
        const active = tab.exact
          ? pathname === tab.href
          : pathname === tab.href || pathname.startsWith(`${tab.href}/`)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              active ? 'bg-ink text-paper' : 'text-muted-foreground hover:text-ink',
            )}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
