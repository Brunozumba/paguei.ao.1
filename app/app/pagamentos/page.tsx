import type { Metadata } from 'next'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { PaymentsTable } from '@/components/app/payments-table'
import { buttonVariants } from '@/components/ui/button'
import { requireAccount } from '@/lib/pay/account'
import { listPaymentsForUser } from '@/lib/pay/payments'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Pagamentos',
}

const FILTERS = [
  { value: '', label: 'Todos' },
  { value: 'paid', label: 'Pagos' },
  { value: 'pending', label: 'Pendentes' },
  { value: 'failed', label: 'Falhados' },
]

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const account = await requireAccount()
  const params = await searchParams
  const status = params.status && ['paid', 'pending', 'failed'].includes(params.status)
    ? params.status
    : null

  const payments = await listPaymentsForUser(account.user.id, { status, limit: 100 })

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Ledger"
        title="Pagamentos"
        description="Todos os pagamentos criados por API, MCP, cobranças e pelo painel. Cada pagamento confirmado é liquidado na tua conta bancária."
        action={
          <Link href="/app/pagamentos/novo" className={cn(buttonVariants(), 'h-10 gap-2 px-4')}>
            <Plus className="size-4" />
            Novo pagamento
          </Link>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {FILTERS.map((filter) => {
          const active = (status ?? '') === filter.value
          const href = filter.value ? `/app/pagamentos?status=${filter.value}` : '/app/pagamentos'
          return (
            <Link
              key={filter.label}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'inline-flex h-9 items-center rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                active
                  ? 'border-ink bg-ink text-paper'
                  : 'border-border bg-surface text-muted-foreground hover:border-ink/30 hover:text-ink',
              )}
            >
              {filter.label}
            </Link>
          )
        })}
        <span className="ml-auto font-mono text-xs text-muted-foreground">
          {payments.length} {payments.length === 1 ? 'resultado' : 'resultados'}
        </span>
      </div>

      <PaymentsTable payments={payments} />
    </div>
  )
}
