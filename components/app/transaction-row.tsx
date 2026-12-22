import {
  ArrowDownLeft,
  ArrowUpRight,
  Link2,
  Plus,
  Sparkles,
  type LucideIcon,
} from 'lucide-react'
import { formatDateTime, formatSignedKz } from '@/lib/paguei/format'
import { TRANSACTION_TYPE_LABELS, type TransactionRow } from '@/lib/paguei/queries'

function visualFor(transaction: TransactionRow): { icon: LucideIcon; tone: string } {
  if (transaction.type === 'welcome_bonus') {
    return { icon: Sparkles, tone: 'bg-brand text-brand-foreground' }
  }
  if (transaction.type === 'topup') {
    return { icon: Plus, tone: 'bg-accent text-ink' }
  }
  if (transaction.type === 'payment_link') {
    return {
      icon: Link2,
      tone:
        transaction.direction === 'in'
          ? 'bg-gold text-gold-foreground'
          : 'bg-ink text-surface',
    }
  }
  return transaction.direction === 'in'
    ? { icon: ArrowDownLeft, tone: 'bg-gold text-gold-foreground' }
    : { icon: ArrowUpRight, tone: 'bg-ink text-surface' }
}

export function TransactionRowItem({
  transaction,
}: {
  transaction: TransactionRow
}) {
  const { icon: Icon, tone } = visualFor(transaction)
  const typeLabel = TRANSACTION_TYPE_LABELS[transaction.type] ?? 'Movimento'
  const meta = [
    typeLabel,
    transaction.counterpartyTag ? `@${transaction.counterpartyTag}` : null,
    formatDateTime(transaction.createdAt),
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex items-center gap-3.5 py-4">
      <span
        className={`inline-flex size-10 shrink-0 items-center justify-center rounded-xl ${tone}`}
      >
        <Icon className="size-[18px]" strokeWidth={2.4} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink sm:text-[0.95rem]">
          {transaction.description}
        </p>
        <p className="mt-1 truncate text-xs text-muted-foreground">{meta}</p>
      </div>

      <div className="shrink-0 text-right">
        <p className="font-display text-[0.95rem] leading-tight font-extrabold tracking-[-0.02em] whitespace-nowrap text-ink sm:text-base">
          {formatSignedKz(transaction.amountCents, transaction.direction as 'in' | 'out')}
        </p>
        <p className="mt-1 font-mono text-[0.65rem] text-muted-foreground">
          {transaction.reference}
        </p>
      </div>
    </div>
  )
}
