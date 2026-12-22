import type { Metadata } from 'next'
import Link from 'next/link'
import { Download, ReceiptText } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { TransactionRowItem } from '@/components/app/transaction-row'
import { buttonVariants } from '@/components/ui/button'
import { requireAccount } from '@/lib/paguei/account'
import { formatDayLabel, luandaDayKey } from '@/lib/paguei/format'
import {
  getTransactions,
  type TransactionFilter,
  type TransactionRow,
} from '@/lib/paguei/queries'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Atividade',
}

const filters: { key: TransactionFilter; label: string; href: string }[] = [
  { key: 'all', label: 'Todos', href: '/app/atividade' },
  { key: 'in', label: 'Entradas', href: '/app/atividade?tipo=entradas' },
  { key: 'out', label: 'Saídas', href: '/app/atividade?tipo=saidas' },
]

const emptyCopy: Record<TransactionFilter, { title: string; copy: string }> = {
  all: {
    title: 'Sem movimentos por aqui.',
    copy: 'Assim que fizeres uma transferência, receberes um pagamento ou carregares saldo, tudo aparece neste extrato.',
  },
  in: {
    title: 'Ainda não há entradas.',
    copy: 'Cria um link de pagamento e partilha-o para começares a receber na tua carteira.',
  },
  out: {
    title: 'Ainda não há saídas.',
    copy: 'Quando transferires ou pagares um link, o movimento fica registado aqui com a respetiva referência.',
  },
}

function resolveFilter(raw: string | string[] | undefined): TransactionFilter {
  const value = typeof raw === 'string' ? raw : ''
  if (value === 'entradas') return 'in'
  if (value === 'saidas') return 'out'
  return 'all'
}

export default async function ActivityPage({
  searchParams,
}: {
  searchParams: Promise<{ tipo?: string | string[] }>
}) {
  const params = await searchParams
  const activeFilter = resolveFilter(params.tipo)

  const account = await requireAccount()
  const transactions = await getTransactions(account.user.id, {
    filter: activeFilter,
    limit: 200,
  })

  const now = new Date()
  const groups: { key: string; label: string; items: TransactionRow[] }[] = []
  const groupIndex = new Map<string, number>()

  for (const transaction of transactions) {
    const key = luandaDayKey(transaction.createdAt)
    const existingIndex = groupIndex.get(key)
    if (existingIndex === undefined) {
      groupIndex.set(key, groups.length)
      groups.push({
        key,
        label: formatDayLabel(transaction.createdAt, now),
        items: [transaction],
      })
    } else {
      groups[existingIndex].items.push(transaction)
    }
  }

  const empty = emptyCopy[activeFilter]

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow="Extrato"
        title="A tua atividade."
        description="Todos os movimentos da tua carteira, do mais recente para o mais antigo."
        action={
          <a
            href="/app/atividade/exportar"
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

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <nav
          aria-label="Filtrar movimentos"
          className="inline-flex w-fit rounded-full border border-border bg-surface p-1"
        >
          {filters.map((filter) => {
            const active = filter.key === activeFilter
            return (
              <Link
                key={filter.key}
                href={filter.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'inline-flex h-9 items-center rounded-full px-4 text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                  active
                    ? 'bg-ink text-surface'
                    : 'text-muted-foreground hover:text-ink',
                )}
              >
                {filter.label}
              </Link>
            )
          })}
        </nav>
        <p className="text-xs text-muted-foreground">
          {transactions.length === 0
            ? 'Nenhum movimento para mostrar'
            : `${transactions.length} ${transactions.length === 1 ? 'movimento' : 'movimentos'}${
                transactions.length === 200 ? ' (mais recentes)' : ''
              }`}
        </p>
      </div>

      {groups.length === 0 ? (
        <div className="flex flex-col items-start rounded-[1.6rem] border border-dashed border-border bg-surface p-8">
          <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-accent text-ink">
            <ReceiptText className="size-5" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-bold tracking-[-0.03em] text-ink">
            {empty.title}
          </h2>
          <p className="mt-2 max-w-md leading-relaxed text-muted-foreground">{empty.copy}</p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              href="/app/transferir"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'h-10 rounded-full px-4 text-sm font-semibold',
              )}
            >
              Fazer transferência
            </Link>
            <Link
              href="/app/receber"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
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
                  {group.items.length} {group.items.length === 1 ? 'movimento' : 'movimentos'}
                </span>
              </div>
              <div className="mt-1 divide-y divide-border">
                {group.items.map((transaction) => (
                  <TransactionRowItem key={transaction.id} transaction={transaction} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
