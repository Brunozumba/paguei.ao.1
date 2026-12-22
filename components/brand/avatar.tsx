import { cn } from '@/lib/utils'
import { initials } from '@/lib/paguei/format'

type AvatarTone = 'ink' | 'gold' | 'brand' | 'surface'
type AvatarSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl'

const toneClasses: Record<AvatarTone, string> = {
  ink: 'bg-ink text-surface',
  gold: 'bg-gold text-gold-foreground',
  brand: 'bg-brand text-brand-foreground',
  surface: 'border border-border bg-surface text-ink',
}

const sizeClasses: Record<AvatarSize, string> = {
  sm: 'size-9 rounded-xl text-xs',
  md: 'size-10 rounded-xl text-sm',
  lg: 'size-12 rounded-[0.95rem] text-base',
  xl: 'size-16 rounded-2xl text-xl',
  '2xl': 'size-20 rounded-[1.6rem] text-2xl',
}

export function InitialsAvatar({
  name,
  tone = 'ink',
  size = 'md',
  className,
}: {
  name: string
  tone?: AvatarTone
  size?: AvatarSize
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-display font-extrabold leading-none tracking-[-0.03em]',
        toneClasses[tone],
        sizeClasses[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}
