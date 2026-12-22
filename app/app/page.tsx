import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Link2, Plus, Send } from 'lucide-react'
import { BalanceCard } from '@/components/app/balance-card'
import { CopyButton } from '@/components/app/copy-button'
import { MonthSummary } from '@/components/app/month-summary'
import { PageHeader } from '@/components/app/page-header'
import { TransactionRowItem } from '@/components/app/transaction-row'
import { buttonVariants } from '@/components/ui/button'
import { requireAccount } from '@/lib/paguei/account'
import {
  firstName,
  formatDateLong,
  formatKz,
  greeting,
} from '@/lib/paguei/format'
import {
  getLinksForUser,
  getMonthTotals,
  getTransactions,
} from '@/lib/paguei/queries'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Visão geral',
}

export default async function DashboardPage() {
  const account = await requireAccount()
  const userId = account.user.id

  const [recent, totals, links] = await Promise.all([
    getTransactions(userId, { limit: 5 }),
    getMonthTotals(userId),
    getLinksForUser(userId),
  ])

  const activeLinks = links.filter((link) => link.status === 'active').slice(0, 3)
  const todayLabel = formatDateLong(new Date())

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow={todayLabel}
        title={`${greeting()}, ${firstName(account.user.name)}.`}
        description="Aqui está o teu dinheiro em movimento."
        action={
          <Link
            href="/app/transferir"
            className={cn(
              buttonVariants({ size: 'lg' }),
              'h-11 gap-2 rounded-full px-5 text-sm font-semibold',
            )}
          >
            <Send className="size-4" />
            Nova transferência
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-5">
        <BalanceCard
          balanceCents={Number(account.wallet.balanceCents)}
          tag={account.profile.tag}
        />
        <MonthSummary
          inCents={totals.inCents}
          outCents={totals.outCents}
          count={totals.count}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-5">
        <section className="rounded-[1.6rem] border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-ink">
              Últimos movimentos
            </h2>
            <Link
              href="/app/atividade"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-ink transition-colors hover:text-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Ver extrato
              <ArrowRight className="size-4" />
            </Link>
          </div>

          {recent.length > 0 ? (
            <div className="mt-2 divide-y divide-border">
              {recent.map((transaction) => (
                <TransactionRowItem key={transaction.id} transaction={transaction} />
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-2xl border border-dashed border-border bg-background/60 p-6 text-center">
              <p className="font-medium text-ink">Ainda não há movimentos.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Faz a tua primeira transferência para começares a ver o teu
                extrato aqui.
              </p>
            </div>
          )}
        </section>

        <section className="flex flex-col rounded-[1.6rem] border border-border bg-surface p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-ink">
              Links de pagamento
            </h2>
            <Link
              href="/app/receber"
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-semibold text-ink transition-colors hover:text-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Gerir
              <ArrowRight className="size-4" />
            </Link>
          </div>

          {activeLinks.length > 0 ? (
            <ul className="mt-4 flex flex-col gap-3">
              {activeLinks.map((link) => (
                <li
                  key={link.id}
                  className="flex items-center gap-3 rounded-2xl border border-border bg-background/50 p-3"
                >
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-gold text-gold-foreground">
                    <Link2 className="size-4" strokeWidth={2.4} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{link.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {link.amountCents != null
                        ? formatKz(link.amountCents)
                        : 'Valor livre'}
                    </p>
                  </div>
                  <CopyButton
                    absolutePath={`/pagar/${link.slug}`}
                    iconOnly
                    ariaLabel={`Copiar link de ${link.title}`}
                    label="Copiar"
                    variant="ghost"
                    size="icon-sm"
                    className="rounded-lg text-muted-foreground hover:text-ink"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4 flex flex-1 flex-col items-start rounded-2xl border border-dashed border-border bg-background/60 p-5">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent text-ink">
                <Link2 className="size-[18px]" />
              </span>
              <p className="mt-3 font-medium text-ink">Ainda sem links ativos.</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                Cria um link com valor fixo ou livre, partilha e recebe assim que
                o pagamento entrar.
              </p>
              <Link
                href="/app/receber"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-brand underline decoration-brand/40 decoration-2 underline-offset-4 hover:decoration-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Plus className="size-4" />
                Criar o meu primeiro link
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
