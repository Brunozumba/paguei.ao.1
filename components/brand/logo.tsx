import Link from 'next/link'
import { cn } from '@/lib/utils'

type LogoProps = {
  href?: string | null
  variant?: 'default' | 'invert' | 'on-brand'
  className?: string
  wordmarkClassName?: string
  markClassName?: string
}

export function Logo({
  href = '/',
  variant = 'default',
  className,
  wordmarkClassName,
  markClassName,
}: LogoProps) {
  const isLight = variant === 'invert'
  const isOnBrand = variant === 'on-brand'

  const content = (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'relative inline-flex size-9 shrink-0 items-center justify-center rounded-[0.8rem] font-display text-[1.35rem] font-extrabold leading-none tracking-[-0.06em]',
          isOnBrand
            ? 'bg-surface text-brand'
            : 'bg-brand text-brand-foreground',
          markClassName,
        )}
      >
        P
        <span
          className={cn(
            'absolute right-1.5 bottom-1.5 size-1.5 rounded-full',
            isOnBrand ? 'bg-ink' : 'bg-gold',
          )}
        />
      </span>
      <span
        className={cn(
          'font-display text-[1.6rem] font-extrabold leading-none tracking-[-0.05em]',
          isLight
            ? 'text-surface'
            : isOnBrand
              ? 'text-brand-foreground'
              : 'text-ink',
          wordmarkClassName,
        )}
      >
        Paguei
      </span>
    </>
  )

  if (!href) {
    return (
      <span className={cn('inline-flex items-center gap-2.5', className)}>
        {content}
        <span className="sr-only">Paguei</span>
      </span>
    )
  }

  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
        className,
      )}
      aria-label="Paguei — página inicial"
    >
      {content}
    </Link>
  )
}
