import type { Metadata } from 'next'
import Link from 'next/link'
import { Download, ReceiptText } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { ReceivedPaymentRowItem } from '@/components/app/received-payment-row'
import { buttonVariants } from '@/components/ui/button'
import { requireAccount } from '@/lib/paguei/account'
import { formatDayLabel, formatKz, luandaDayKey } from '@/lib/paguei/format'
import { getMonthTotals, getReceivedPayments } from '@/lib/paguei/queries'
import type { ReceivedPaymentRow } from '@/lib/paguei/types'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Recebimentos',
}

export default async function ReceivedPaymentsPage() {
  const account = await requireAccount()
  const [payments, totals] = await Promise.all([
    getReceivedPayments(account.user.id, { limit: 200 }),
    getMonthTotals(account.user.id),
  ])

  const now = new Date()
  const groups: { key: string; label: string; items: ReceivedPaymentRow[] }[] = []
  const groupIndex = new Map<string, number>()

  for (const payment of payments) {
    const referenceDate = payment.paidAt ?? now
    const key = luandaDayKey(referenceDate)
    const existingIndex = groupIndex.get(key)
    if (existingIndex === undefined) {
      groupIndex.set(key, groups.length)
      groups.push({
        key,
        label: formatDayLabel(referenceDate, now),
        items: [payment],
      })
    } else {
      groups[existingIndex].items.push(payment)
    }
  }

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow="Extrato"
        title="Os teus recebimentos."
        description="Registo dos pagamentos que recebeste. O dinheiro não fica no Paguei: cada pagamento é dividido no momento e enviado para o teu IBAN."
        action={
          <a
            href="/app/recebimentos/exportar"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'h-11 gap-2 rounded-full bg-surface px-5 text-sm font-semibold',
            )}
          >
            <Download className="size-4" />
            Exportar CSV
          </a>
        }
      />

      <dl className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-4">
          <dt className="text-xs font-medium text-muted-foreground">Recebido este mês</dt>
          <dd className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            {formatKz(totals.receivedCents)}
          </dd>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <dt className="text-xs font-medium text-muted-foreground">Pago pelos clientes</dt>
          <dd className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            {formatKz(totals.grossCents)}
          </dd>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-4">
          <dt className="text-xs font-medium text-muted-foreground">
            Taxas (MoMenu 2% + Paguei 2%)
          </dt>
          <dd className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            {formatKz(totals.momenuFeeCents + totals.pagueiFeeCents)}
          </dd>
        </div>
      </dl>

      {groups.length === 0 ? (
        <div className="flex flex-col items-start rounded-[1.6rem] border border-dashed border-border bg-surface p-8">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-accent text-ink">
            <ReceiptText className="size-5" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-bold tracking-[-0.03em] text-ink">
            Ainda sem recebimentos.
          </h2>
          <p className="mt-2 max-w-md leading-relaxed text-muted-foreground">
            Cria um link de pagamento e partilha-o. Assim que alguém pagar com
            Multicaixa Express ou referência bancária, o pagamento aparece aqui e o
            valor cai na tua conta bancária.
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              href="/app/receber"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'h-10 rounded-full px-4 text-sm font-semibold',
              )}
            >
              Criar link de pagamento
            </Link>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {groups.map((group) => (
            <section
              key={group.key}
              className="rounded-[1.6rem] border border-border bg-surface p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-lg font-bold tracking-[-0.025em] text-ink">
                  {group.label}
                </h2>
                <span className="text-xs text-muted-foreground">
                  {group.items.length} {group.items.length === 1 ? 'pagamento' : 'pagamentos'}
                </span>
              </div>
              <ul className="mt-1 divide-y divide-border">
                {group.items.map((payment) => (
                  <ReceivedPaymentRowItem key={payment.id} payment={payment} />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
