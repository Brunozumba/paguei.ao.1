import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { PaymentStatusBadge } from '@/components/pay/status-badge'
import { paymentMethodLabel, paymentSourceLabel } from '@/lib/pay/constants'
import { formatDateTime, formatKz } from '@/lib/pay/format'
import type { PaymentRow } from '@/lib/pay/payments'

export function PaymentsTable({ payments }: { payments: PaymentRow[] }) {
  if (payments.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border bg-background/60 p-8 text-center">
        <p className="font-medium text-ink">Ainda sem pagamentos.</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Cria uma cobrança ou faz a tua primeira chamada à API para começares a ver pagamentos aqui.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="hidden grid-cols-[1.6fr_0.9fr_0.8fr_1fr_20px] gap-3 border-b border-border bg-background/60 px-4 py-2.5 sm:grid">
        <span className="label-mono text-muted-foreground">Pagamento</span>
        <span className="label-mono text-muted-foreground">Método</span>
        <span className="label-mono text-muted-foreground">Estado</span>
        <span className="label-mono text-right text-muted-foreground">Valor</span>
        <span className="sr-only">Abrir</span>
      </div>
      <ul className="divide-y divide-border">
        {payments.map((payment) => (
          <li key={payment.id}>
            <Link
              href={`/app/pagamentos/${payment.id}`}
              className="group grid grid-cols-[1fr_auto_20px] items-center gap-3 px-4 py-3 transition-colors hover:bg-background/70 focus-visible:bg-background/70 focus-visible:outline-none sm:grid-cols-[1.6fr_0.9fr_0.8fr_1fr_20px]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{payment.description}</p>
                <p className="mt-0.5 truncate font-mono text-[0.68rem] text-muted-foreground">
                  {payment.id} · {paymentSourceLabel(payment.source)}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground sm:hidden">
                  {formatDateTime(payment.createdAt)} · {paymentMethodLabel(payment.method)}
                </p>
              </div>
              <span className="hidden truncate text-sm text-muted-foreground sm:block">
                {paymentMethodLabel(payment.method)}
              </span>
              <span className="hidden sm:block">
                <PaymentStatusBadge status={payment.status} />
              </span>
              <div className="text-right">
                <p className="text-sm font-semibold whitespace-nowrap tabular-nums text-ink">
                  {formatKz(Number(payment.amountCents))}
                </p>
                <p className="mt-0.5 text-xs whitespace-nowrap text-muted-foreground">
                  {formatDateTime(payment.createdAt)}
                </p>
              </div>
              <ArrowUpRight className="hidden size-4 text-muted-foreground transition-colors group-hover:text-ink sm:block" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
