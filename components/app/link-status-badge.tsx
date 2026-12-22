import type { LinkStatus } from '@/lib/paguei/types'
import { cn } from '@/lib/utils'

const statusConfig: Record<
  LinkStatus,
  { label: string; className: string; dotClassName: string }
> = {
  active: {
    label: 'Ativo',
    className: 'bg-gold/25 text-ink',
    dotClassName: 'bg-brand',
  },
  paid: {
    label: 'Pago',
    className: 'bg-ink text-surface',
    dotClassName: 'bg-gold',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'bg-muted text-muted-foreground',
    dotClassName: 'bg-muted-foreground/60',
  },
}

export function LinkStatusBadge({
  status,
  className,
}: {
  status: LinkStatus
  className?: string
}) {
  const config = statusConfig[status]

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.65rem] font-bold tracking-[0.12em] uppercase',
        config.className,
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 rounded-full', config.dotClassName)} />
      {config.label}
    </span>
  )
}
