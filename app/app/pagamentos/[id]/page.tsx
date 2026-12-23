import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink, Landmark } from 'lucide-react'
import { RefreshPaymentButton } from '@/components/app/refresh-payment-button'
import { CodeBlock } from '@/components/pay/code-block'
import { CopyButton } from '@/components/pay/copy-button'
import { PaymentStatusBadge } from '@/components/pay/status-badge'
import {
  paymentMethodLabel,
  paymentSourceLabel,
} from '@/lib/pay/constants'
import { formatDateTime, formatKz } from '@/lib/pay/format'
import {
  getPaymentForUser,
  parseMetadata,
} from '@/lib/pay/payments'
import { requireAccount } from '@/lib/pay/account'

export const metadata: Metadata = {
  title: 'Detalhe do pagamento',
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <dt className="label-mono shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm break-words text-ink sm:text-right">{children}</dd>
    </div>
  )
}

export default async function PaymentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const account = await requireAccount()
  const payment = await getPaymentForUser(account.user.id, id)
  if (!payment) notFound()

  const metadata = parseMetadata(payment.metadata)
  const amountCents = Number(payment.amountCents)
  const hasBankReference = Boolean(payment.entity && payment.referenceNumber)

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/app/pagamentos"
        className="inline-flex w-fit items-center gap-1.5 rounded-lg px-1 py-0.5 text-sm font-medium text-muted-foreground transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" />
        Pagamentos
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <PaymentStatusBadge status={payment.status} />
            <span className="rounded-full bg-muted px-2.5 py-0.5 font-mono text-[0.68rem] tracking-wide text-muted-foreground uppercase">
              {paymentMethodLabel(payment.method)}
            </span>
            <span className="font-mono text-[0.68rem] tracking-wide text-muted-foreground uppercase">
              {paymentSourceLabel(payment.source)}
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-balance text-ink">
            {payment.description}
          </h1>
          <div className="mt-1 flex items-center gap-1">
            <code className="font-mono text-xs text-muted-foreground">{payment.id}</code>
            <CopyButton value={payment.id} ariaLabel="Copiar id do pagamento" />
          </div>
        </div>
        <div className="shrink-0 sm:text-right">
          <p className="label-mono text-muted-foreground">Valor</p>
          <p className="mt-1 text-3xl font-semibold tracking-[-0.04em] tabular-nums text-ink">
            {formatKz(amountCents)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Liquidado na tua conta bancária via MoMenu
          </p>
        </div>
      </header>

      {payment.status === 'failed' && payment.failureReason ? (
        <div className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          O pagamento falhou. Motivo:{' '}
          <span className="font-mono text-xs">{payment.failureReason}</span>
        </div>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-ink">Detalhes</h2>
            <dl className="mt-1 divide-y divide-border">
              <Row label="Método">{paymentMethodLabel(payment.method)}</Row>
              <Row label="Telemóvel">
                <span className="font-mono text-xs">{payment.phoneNumber}</span>
              </Row>
              <Row label="Cliente">
                {payment.customerName || (
                  <span className="text-muted-foreground">Consumidor Final</span>
                )}
              </Row>
              {payment.customerNif ? (
                <Row label="NIF">
                  <span className="font-mono text-xs">{payment.customerNif}</span>
                </Row>
              ) : null}
              {payment.customerEmail ? <Row label="Email">{payment.customerEmail}</Row> : null}
              <Row label="Referência">
                {payment.reference || <span className="text-muted-foreground">—</span>}
              </Row>
              <Row label="Criado em">{formatDateTime(payment.createdAt)}</Row>
              {payment.paidAt ? (
                <Row label="Pago em">{formatDateTime(payment.paidAt)}</Row>
              ) : null}
              <Row label="Atualizado em">{formatDateTime(payment.updatedAt)}</Row>
            </dl>
          </section>

          {hasBankReference ? (
            <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold tracking-[-0.02em] text-ink">
                <Landmark className="size-4 text-money" />
                Referência bancária
              </h2>
              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-lg border border-border bg-background/60 p-3">
                  <p className="label-mono text-muted-foreground">Entidade</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-ink">{payment.entity}</p>
                </div>
                <div className="rounded-lg border border-border bg-background/60 p-3">
                  <p className="label-mono text-muted-foreground">Referência</p>
                  <p className="mt-1 font-mono text-lg font-semibold break-all text-ink">
                    {payment.referenceNumber}
                  </p>
                </div>
                <div className="rounded-lg border border-border bg-background/60 p-3">
                  <p className="label-mono text-muted-foreground">Prazo</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-ink">
                    {payment.dueDate ?? '—'}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                O cliente paga no ATM ou homebanking com estes dados. A confirmação chega por
                webhook da MoMenu e dispara o evento <code className="font-mono">payment.confirmed</code>.
              </p>
            </section>
          ) : null}

          {metadata ? (
            <section>
              <h2 className="mb-2 text-base font-semibold tracking-[-0.02em] text-ink">Metadata</h2>
              <CodeBlock code={JSON.stringify(metadata, null, 2)} title="metadata" language="json" tone="light" />
            </section>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-ink">Ações</h2>
            <div className="mt-3 flex flex-col gap-2">
              {payment.status === 'pending' ? <RefreshPaymentButton paymentId={payment.id} /> : null}
              {payment.invoiceUrl ? (
                <a
                  href={payment.invoiceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-ink/85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  Ver fatura
                  <ExternalLink className="size-4" />
                </a>
              ) : null}
              <CopyButton
                value={payment.id}
                label="Copiar id do pagamento"
                variant="outline"
                className="h-10 justify-center"
              />
            </div>
            {payment.status === 'pending' ? (
              <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                O estado também atualiza automaticamente quando a MoMenu envia o webhook de
                confirmação.
              </p>
            ) : null}
          </section>

          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-ink">Linha do tempo</h2>
            <ol className="mt-4 flex flex-col gap-4">
              <li className="flex gap-3">
                <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-ink" />
                <div>
                  <p className="text-sm font-medium text-ink">Pagamento criado</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatDateTime(payment.createdAt)}
                  </p>
                </div>
              </li>
              {payment.status === 'paid' ? (
                <li className="flex gap-3">
                  <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-money" />
                  <div>
                    <p className="text-sm font-medium text-ink">Confirmado e liquidado</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {payment.paidAt ? formatDateTime(payment.paidAt) : '—'} · valor enviado para a
                      tua conta bancária
                    </p>
                  </div>
                </li>
              ) : null}
              {payment.status === 'failed' ? (
                <li className="flex gap-3">
                  <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-destructive" />
                  <div>
                    <p className="text-sm font-medium text-ink">Falhou</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDateTime(payment.updatedAt)}
                    </p>
                  </div>
                </li>
              ) : null}
              {payment.status === 'pending' ? (
                <li className="flex gap-3">
                  <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 animate-blink rounded-full bg-warning" />
                  <div>
                    <p className="text-sm font-medium text-ink">A aguardar o cliente</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {payment.method === 'mcx'
                        ? 'Pedido enviado para o Multicaixa Express do cliente.'
                        : 'Referência emitida, à espera de pagamento no ATM ou homebanking.'}
                    </p>
                  </div>
                </li>
              ) : null}
            </ol>
          </section>
        </div>
      </div>
    </div>
  )
}
