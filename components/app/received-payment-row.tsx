import { Landmark, Smartphone } from 'lucide-react'
import { momenuMethodLabel } from '@/lib/momenu/settle'
import { formatDateTime, formatKz, splitStatusLabel } from '@/lib/paguei/format'
import type { ReceivedPaymentRow } from '@/lib/paguei/types'
import { cn } from '@/lib/utils'

export function ReceivedPaymentRowItem({ payment }: { payment: ReceivedPaymentRow }) {
  const isReference = payment.method === 'reference'
  const Icon = isReference ? Landmark : Smartphone
  const grossCents = payment.amountCents
  const feesCents = (payment.feeCents ?? 0) + (payment.platformFeeCents ?? 0)
  const receivedCents = payment.beneficiaryCents ?? grossCents - feesCents
  const splitLabel = splitStatusLabel(payment.splitStatus)
  const splitSettled = payment.splitStatus === 'completed'
  const splitProblem = payment.splitStatus === 'failed' || payment.splitStatus === 'partial'

  return (
    <li className="flex items-start gap-3 py-3.5">
      <span
        className={cn(
          'mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-xl',
          isReference ? 'bg-gold text-gold-foreground' : 'bg-accent text-ink',
        )}
      >
        <Icon className="size-[18px]" strokeWidth={2.2} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink">
          {payment.linkTitle ?? 'Pagamento recebido'}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {momenuMethodLabel(payment.method)}
          {payment.paidAt ? ` · ${formatDateTime(payment.paidAt)}` : ''}
        </p>
        {splitLabel && !splitSettled ? (
          <p
            className={cn(
              'mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[0.68rem] font-semibold',
              splitProblem
                ? 'bg-destructive/10 text-destructive'
                : 'bg-gold/30 text-ink',
            )}
          >
            {splitLabel}
            {splitProblem && payment.splitReason ? ` · ${payment.splitReason}` : ''}
          </p>
        ) : null}
      </div>

      <div className="shrink-0 text-right">
        <p className="font-display text-base leading-none font-extrabold tracking-[-0.02em] text-ink">
          + {formatKz(receivedCents)}
        </p>
        <p className="mt-1 text-[0.68rem] text-muted-foreground">
          Pago {formatKz(grossCents)}
          {feesCents > 0 ? ` · taxas ${formatKz(feesCents)}` : ''}
        </p>
      </div>
    </li>
  )
}
