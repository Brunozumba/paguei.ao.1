import { paymentStatusLabel } from '@/lib/pay/constants'
import { cn } from '@/lib/utils'

export function PaymentStatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[0.68rem] font-medium tracking-wide uppercase',
        status === 'paid' && 'bg-money-soft text-money',
        status === 'failed' && 'bg-destructive/10 text-destructive',
        status === 'pending' && 'bg-warning-soft text-warning',
        !['paid', 'failed', 'pending'].includes(status) && 'bg-muted text-muted-foreground',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-1.5 rounded-full',
          status === 'paid' && 'bg-money',
          status === 'failed' && 'bg-destructive',
          status === 'pending' && 'animate-blink bg-warning',
        )}
      />
      {paymentStatusLabel(status)}
    </span>
  )
}

export function StatusDot({ tone }: { tone: 'ok' | 'warn' | 'off' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'size-2 rounded-full',
        tone === 'ok' && 'bg-money',
        tone === 'warn' && 'animate-blink bg-warning',
        tone === 'off' && 'bg-muted-foreground/50',
      )}
    />
  )
}
