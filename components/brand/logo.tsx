import Link from 'next/link'
import { cn } from '@/lib/utils'

export function Logo({
  href = '/',
  invert = false,
  className,
}: {
  href?: string
  invert?: boolean
  className?: string
}) {
  return (
    <Link
      href={href}
      aria-label="Paguei — página inicial"
      className={cn(
        'inline-flex items-center gap-2.5 rounded-full focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex size-9 -rotate-3 items-center justify-center rounded-xl border-2 border-ink font-display text-lg font-extrabold',
          invert ? 'bg-sun text-ink shadow-[0_3px_0_0_var(--paper)]' : 'bg-brand text-brand-foreground shadow-[0_3px_0_0_var(--ink)]',
        )}
      >
        P
      </span>
      <span
        className={cn(
          'font-display text-[1.35rem] leading-none font-extrabold tracking-[-0.045em]',
          invert ? 'text-paper' : 'text-ink',
        )}
      >
        paguei
        <span className="text-brand">.</span>
      </span>
    </Link>
  )
}
