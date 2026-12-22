import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { momenuPayments, paymentLinks, transactions, wallets } from '@/lib/db/schema'
import type {
  MomenuMethod,
  MomenuPaymentKind,
  MomenuPaymentStatus,
  PaymentIntentSummary,
} from '@/lib/paguei/types'

export type MomenuPaymentRow = typeof momenuPayments.$inferSelect

const METHOD_LABELS: Record<string, string> = {
  mcx: 'Multicaixa Express',
  reference: 'Referência bancária',
}

export function momenuMethodLabel(method: string): string {
  return METHOD_LABELS[method] ?? 'Pagamento online'
}

export function toPaymentSummary(
  row: MomenuPaymentRow,
  newBalanceCents: number | null,
): PaymentIntentSummary {
  const status: MomenuPaymentStatus =
    row.status === 'paid' ? 'paid' : row.status === 'failed' ? 'failed' : 'pending'

  return {
    id: row.id,
    kind: (row.kind === 'link' ? 'link' : 'topup') as MomenuPaymentKind,
    method: (row.method === 'reference' ? 'reference' : 'mcx') as MomenuMethod,
    status,
    amountCents: Number(row.amountCents),
    phoneNumber: row.phoneNumber,
    transactionId: row.transactionId,
    referenceNumber: row.referenceNumber,
    entity: row.entity,
    dueDate: row.dueDate,
    invoiceUrl: row.invoiceUrl,
    failureReason: row.failureReason,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
    newBalanceCents,
  }
}

export async function getWalletBalanceCents(userId: string): Promise<number> {
  const [wallet] = await db
    .select({ balanceCents: wallets.balanceCents })
    .from(wallets)
    .where(eq(wallets.userId, userId))
    .limit(1)
  return Number(wallet?.balanceCents ?? 0)
}

export async function markMomenuPaymentFailed(
  paymentId: string,
  reason: string | null,
): Promise<MomenuPaymentRow | null> {
  const [updated] = await db
    .update(momenuPayments)
    .set({ status: 'failed', failureReason: reason, updatedAt: new Date() })
    .where(and(eq(momenuPayments.id, paymentId), eq(momenuPayments.status, 'pending')))
    .returning()

  if (updated) return updated

  const [existing] = await db
    .select()
    .from(momenuPayments)
    .where(eq(momenuPayments.id, paymentId))
    .limit(1)
  return existing ?? null
}

/**
 * Credits the wallet for a confirmed MoMenu payment exactly once. Safe to call
 * from the webhook, the status check and retries: the payment row is locked and
 * only moves to `paid` on the first confirmation.
 */
export async function applyMomenuPaymentConfirmation(
  paymentId: string,
  options: { invoiceUrl?: string | null; paidAt?: Date } = {},
): Promise<{ payment: MomenuPaymentRow; newBalanceCents: number } | null> {
  return db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(momenuPayments)
      .where(eq(momenuPayments.id, paymentId))
      .for('update')

    if (!payment) return null

    const invoiceUrl = options.invoiceUrl ?? payment.invoiceUrl
    const paidAt = options.paidAt ?? new Date()

    if (payment.status === 'paid') {
      const [wallet] = await tx
        .select({ balanceCents: wallets.balanceCents })
        .from(wallets)
        .where(eq(wallets.userId, payment.userId))
        .limit(1)

      if (invoiceUrl && invoiceUrl !== payment.invoiceUrl) {
        await tx
          .update(momenuPayments)
          .set({ invoiceUrl, updatedAt: new Date() })
          .where(eq(momenuPayments.id, payment.id))
      }

      return {
        payment: invoiceUrl ? { ...payment, invoiceUrl } : payment,
        newBalanceCents: Number(wallet?.balanceCents ?? 0),
      }
    }

    const [updatedPayment] = await tx
      .update(momenuPayments)
      .set({
        status: 'paid',
        paidAt,
        invoiceUrl,
        failureReason: null,
        updatedAt: paidAt,
      })
      .where(eq(momenuPayments.id, payment.id))
      .returning()

    await tx.insert(wallets).values({ userId: payment.userId }).onConflictDoNothing()

    const [wallet] = await tx
      .select({ id: wallets.id })
      .from(wallets)
      .where(eq(wallets.userId, payment.userId))
      .for('update')

    if (!wallet) throw new Error('momenu_wallet_missing')

    const [credited] = await tx
      .update(wallets)
      .set({
        balanceCents: sql`${wallets.balanceCents} + ${payment.amountCents}`,
        updatedAt: paidAt,
      })
      .where(eq(wallets.id, wallet.id))
      .returning({ balanceCents: wallets.balanceCents })

    const methodLabel = momenuMethodLabel(payment.method)
    const reference = payment.transactionId
      ? `MOM-${payment.transactionId.replace(/[^A-Za-z0-9]/g, '').slice(0, 12).toUpperCase()}`
      : `MOM-${payment.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase()}`

    let linkTitle: string | null = null
    if (payment.kind === 'link' && payment.paymentLinkId) {
      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.id, payment.paymentLinkId))
        .for('update')

      if (link) {
        linkTitle = link.title
        if (link.status === 'active') {
          await tx
            .update(paymentLinks)
            .set({
              status: 'paid',
              paidAt,
              paidByUserId: payment.payerUserId ?? null,
              paidByName: payment.payerName ?? `Cliente ${methodLabel}`,
              paidByTag: null,
              paidAmountCents: payment.amountCents,
              paymentReference: reference,
              updatedAt: paidAt,
            })
            .where(eq(paymentLinks.id, link.id))
        }
      }
    }

    const isTopUp = payment.kind === 'topup'
    const description = isTopUp
      ? `Carregamento · ${methodLabel}`
      : `Pagamento recebido · ${linkTitle ?? methodLabel}`

    await tx
      .insert(transactions)
      .values({
        userId: payment.userId,
        walletId: wallet.id,
        type: isTopUp ? 'topup' : 'payment_link',
        direction: 'in',
        amountCents: payment.amountCents,
        description,
        counterpartyName:
          payment.payerName ?? (isTopUp ? null : `Cliente ${methodLabel}`),
        counterpartyTag: null,
        reference,
        paymentLinkId: payment.kind === 'link' ? payment.paymentLinkId : null,
        idempotencyKey: `momenu:${payment.id}`,
        createdAt: paidAt,
      })
      .onConflictDoNothing()

    return {
      payment: updatedPayment,
      newBalanceCents: Number(credited?.balanceCents ?? 0),
    }
  })
}
