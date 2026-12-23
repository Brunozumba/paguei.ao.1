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
        'inline-flex items-center gap-2.5 rounded-lg focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex size-8 items-center justify-center rounded-lg font-mono text-[0.9rem] font-bold',
          invert ? 'bg-paper text-ink' : 'bg-ink text-paper',
        )}
      >
        P
      </span>
      <span
        className={cn(
          'text-[1.15rem] font-semibold tracking-[-0.03em]',
          invert ? 'text-paper' : 'text-ink',
        )}
      >
        paguei
        <span className="text-brand">.</span>
      </span>
    </Link>
  )
}
