import type { Metadata } from 'next'
import Link from 'next/link'
import { and, eq, sql } from 'drizzle-orm'
import {
  ArrowRight,
  BookOpen,
  KeyRound,
  Plus,
  Radio,
  Webhook,
} from 'lucide-react'
import { PaymentsTable } from '@/components/app/payments-table'
import { PageHeader } from '@/components/app/page-header'
import { BarChart } from '@/components/pay/bar-chart'
import { CodeBlock } from '@/components/pay/code-block'
import { CopyButton } from '@/components/pay/copy-button'
import { StatusDot } from '@/components/pay/status-badge'
import { buttonVariants } from '@/components/ui/button'
import { db } from '@/lib/db'
import { webhookEndpoints } from '@/lib/db/schema'
import { isMomenuConfigured } from '@/lib/momenu/client'
import { requireAccount } from '@/lib/pay/account'
import { formatDateLong, formatKz, greeting } from '@/lib/pay/format'
import { listLinksForUser } from '@/lib/pay/links'
import { listPaymentsForUser } from '@/lib/pay/payments'
import { getBaseUrl } from '@/lib/pay/url'
import { getOverviewStats } from '@/lib/pay/usage'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Visão geral',
}

function Stat({
  label,
  value,
  hint,
  dot,
}: {
  label: string
  value: string
  hint?: string
  dot: string
}) {
  return (
    <div className="panel p-4 sm:p-5">
      <p className="flex items-center gap-2">
        <span aria-hidden="true" className={cn('size-2 rounded-full', dot)} />
        <span className="label-mono text-muted-foreground">{label}</span>
      </p>
      <p className="mt-2 font-display text-[1.65rem] leading-none font-extrabold tracking-[-0.04em] tabular-nums text-ink sm:text-[1.9rem]">
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

export default async function OverviewPage() {
  const [account, baseUrl] = await Promise.all([requireAccount(), getBaseUrl()])
  const userId = account.user.id

  const [stats, recent, links, webhookRows] = await Promise.all([
    getOverviewStats(userId),
    listPaymentsForUser(userId, { limit: 6 }),
    listLinksForUser(userId),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(webhookEndpoints)
      .where(and(eq(webhookEndpoints.userId, userId), eq(webhookEndpoints.status, 'active'))),
  ])

  const activeWebhooks = Number(webhookRows[0]?.count ?? 0)
  const primaryKey = account.keys.find((key) => key.status === 'active') ?? account.keys[0]
  const engineReady = isMomenuConfigured()
  const activeLinks = links.filter((link) => link.status === 'active').slice(0, 4)

  const curlSnippet = `curl -X POST ${baseUrl}/api/v1/payments \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 2500,
    "method": "mcx",
    "phone": "923456789",
    "description": "Consultoria"
  }'`

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow={formatDateLong(new Date())}
        title={`${greeting()}, ${account.merchant.name}.`}
        description="Receba pagamentos em Kwanzas com liquidação imediata na sua conta. Integra por API, cobrança, checkout embutido ou MCP."
        action={
          <>
            <Link
              href="/app/pagamentos/novo"
              className={cn(buttonVariants({ variant: 'outline' }), 'h-10 gap-2 px-4')}
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Novo pagamento</span>
              <span className="sm:hidden">Pagar</span>
            </Link>
            <Link href="/app/cobrancas" className={cn(buttonVariants(), 'h-10 gap-2 px-4')}>
              <Plus className="size-4" />
              Nova cobrança
            </Link>
          </>
        }
      />

      <section aria-label="Resumo do mês" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          dot="bg-money"
          label="Recebido este mês"
          value={formatKz(stats.monthPaidCents)}
          hint={`${stats.monthPaidCount} ${stats.monthPaidCount === 1 ? 'pagamento pago' : 'pagamentos pagos'}`}
        />
        <Stat
          dot="bg-brand"
          label="Pagamentos este mês"
          value={String(stats.monthTotalCount)}
          hint="Criados por API, cobrança ou painel"
        />
        <Stat
          dot="bg-warning"
          label="Pendentes"
          value={String(stats.pendingCount)}
          hint="À espera de confirmação do cliente"
        />
        <Stat
          dot="bg-sun"
          label="Taxa de sucesso"
          value={`${stats.successRate}%`}
          hint={`${stats.failedCount} falhados no total`}
        />
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
        <section className="panel p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
                Volume recebido
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Últimos 14 dias · valores pagos</p>
            </div>
            <span className="rounded-md bg-money-soft px-2 py-1 font-mono text-[0.65rem] tracking-wide text-money uppercase">
              AOA
            </span>
          </div>
          <div className="mt-5">
            <BarChart
              data={stats.daily.map((point) => ({
                label: point.label,
                value: point.value,
                secondary: point.secondary,
              }))}
              tone="money"
              formatValue={(value) => formatKz(value)}
              emptyLabel="Os pagamentos confirmados aparecem aqui"
            />
          </div>
        </section>

        <section className="panel-dark flex flex-col p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-paper">
              Estado da integração
            </h2>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/15 px-2.5 py-0.5 font-mono text-[0.62rem] tracking-wide text-paper/70 uppercase">
              <StatusDot tone={engineReady ? 'ok' : 'warn'} />
              {engineReady ? 'Operacional' : 'Motor pendente'}
            </span>
          </div>

          <ul className="mt-5 flex flex-col divide-y divide-paper/10">
            <li className="flex items-center justify-between gap-3 py-3">
              <span className="flex min-w-0 items-center gap-2.5 text-sm text-paper/75">
                <KeyRound className="size-4 shrink-0 text-paper/50" />
                Chave secreta
              </span>
              <span className="flex items-center gap-1">
                <code className="font-mono text-xs text-paper">
                  sk_live_••••{primaryKey?.lastFour ?? '••••'}
                </code>
                {primaryKey ? (
                  <CopyButton
                    value={primaryKey.secretKey}
                    ariaLabel="Copiar chave secreta"
                    className="text-paper/50 hover:border-paper/20 hover:bg-paper/10 hover:text-paper"
                  />
                ) : null}
              </span>
            </li>
            <li className="flex items-center justify-between gap-3 py-3">
              <span className="flex items-center gap-2.5 text-sm text-paper/75">
                <Webhook className="size-4 text-paper/50" />
                Endpoints de webhook
              </span>
              <span className="font-mono text-xs text-paper">
                {activeWebhooks} {activeWebhooks === 1 ? 'ativo' : 'ativos'}
              </span>
            </li>
            <li className="flex items-center justify-between gap-3 py-3">
              <span className="flex items-center gap-2.5 text-sm text-paper/75">
                <Radio className="size-4 text-paper/50" />
                Motor Multicaixa
              </span>
              <span className="font-mono text-xs text-paper">
                {engineReady ? 'MoMenu ligado' : 'Sem chave MoMenu'}
              </span>
            </li>
          </ul>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <Link
              href="/app/desenvolvedores"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-sun px-3 text-sm font-bold text-ink shadow-[0_3px_0_0_rgba(0,0,0,0.35)] transition-all hover:bg-sun active:translate-y-[2px] active:shadow-none focus-visible:ring-3 focus-visible:ring-paper/40 focus-visible:outline-none"
            >
              <KeyRound className="size-4" />
              Chaves & API
            </Link>
            <Link
              href="/docs"
              target="_blank"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-paper/20 px-3 text-sm font-semibold text-paper transition-colors hover:bg-paper/10 focus-visible:ring-3 focus-visible:ring-paper/40 focus-visible:outline-none"
            >
              <BookOpen className="size-4" />
              Documentação
            </Link>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.55fr_1fr]">
        <section>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
              Pagamentos recentes
            </h2>
            <Link
              href="/app/pagamentos"
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Ver todos
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <PaymentsTable payments={recent} />
        </section>

        <div className="flex flex-col gap-4">
          <section className="panel p-5">
            <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
              Primeira chamada
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Usa a chave secreta da tua conta para criar um pagamento Multicaixa Express.
            </p>
            <CodeBlock code={curlSnippet} title="POST /api/v1/payments" className="mt-3" />
          </section>

          <section className="panel p-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
                Cobranças ativas
              </h2>
              <Link
                href="/app/cobrancas"
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-semibold text-muted-foreground transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                Gerir
                <ArrowRight className="size-4" />
              </Link>
            </div>
            {activeLinks.length > 0 ? (
              <ul className="mt-3 flex flex-col gap-2">
                {activeLinks.map((link) => (
                  <li
                    key={link.id}
                    className="flex items-center gap-3 rounded-lg border border-border bg-background/50 px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink">{link.title}</p>
                      <p className="mt-0.5 truncate font-mono text-[0.68rem] text-muted-foreground">
                        /pagar/{link.slug}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                      {link.amountCents != null ? formatKz(Number(link.amountCents)) : 'Livre'}
                    </span>
                    <CopyButton
                      value={`${baseUrl}/pagar/${link.slug}`}
                      ariaLabel={`Copiar link de ${link.title}`}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 rounded-lg border border-dashed border-border bg-background/60 px-4 py-5 text-sm text-muted-foreground">
                Cria uma cobrança para partilhares um link de pagamento ou embutir o checkout no teu
                site.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
