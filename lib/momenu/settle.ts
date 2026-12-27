import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { momenuPayments, paymentLinks } from '@/lib/db/schema'
import type { MomenuSplit } from '@/lib/momenu/split'
import type {
  MomenuMethod,
  MomenuPaymentStatus,
  PaymentIntentSummary,
  PaymentSplitSummary,
} from '@/lib/paguei/types'

export type MomenuPaymentRow = typeof momenuPayments.$inferSelect

const METHOD_LABELS: Record<string, string> = {
  mcx: 'Multicaixa Express',
  reference: 'Referência bancária',
}

export function momenuMethodLabel(method: string): string {
  return METHOD_LABELS[method] ?? 'Pagamento online'
}

function splitSummary(row: MomenuPaymentRow): PaymentSplitSummary | null {
  if (
    row.splitStatus == null &&
    row.beneficiaryCents == null &&
    row.platformFeeCents == null
  ) {
    return null
  }

  return {
    splitStatus: row.splitStatus,
    feeCents: row.feeCents == null ? null : Number(row.feeCents),
    netCents: row.netCents == null ? null : Number(row.netCents),
    platformFeeCents: row.platformFeeCents == null ? null : Number(row.platformFeeCents),
    beneficiaryCents: row.beneficiaryCents == null ? null : Number(row.beneficiaryCents),
    splitReason: row.splitReason,
    platformInvoiceUrl: row.platformInvoiceUrl,
  }
}

export function toPaymentSummary(row: MomenuPaymentRow): PaymentIntentSummary {
  const status: MomenuPaymentStatus =
    row.status === 'paid' ? 'paid' : row.status === 'failed' ? 'failed' : 'pending'

  return {
    id: row.id,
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
    split: splitSummary(row),
  }
}

/** Campos de split devolvidos pela MoMenu, prontos para gravar. */
export function splitColumns(split: MomenuSplit | null | undefined) {
  if (!split) return {}

  return {
    feeCents: split.feeCents,
    netCents: split.netCents,
    platformFeeCents: split.platformFeeCents,
    beneficiaryCents: split.beneficiaryCents,
    splitStatus: split.status,
    splitReason: split.reason,
    platformInvoiceUrl: split.platformInvoiceUrl,
  }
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
 * Confirma um pagamento MoMenu e guarda o estado do split exatamente uma vez.
 * O dinheiro não fica no Paguei: o split da MoMenu envia a parte do vendedor
 * para o IBAN dele e a comissão do Paguei para a conta MoMenu do Paguei.
 * Pode ser chamado pelo webhook, pela verificação de estado e por retries.
 */
export async function applyMomenuPaymentConfirmation(
  paymentId: string,
  options: { invoiceUrl?: string | null; paidAt?: Date; split?: MomenuSplit | null } = {},
): Promise<MomenuPaymentRow | null> {
  return db.transaction(async (tx) => {
    const [payment] = await tx
      .select()
      .from(momenuPayments)
      .where(eq(momenuPayments.id, paymentId))
      .for('update')

    if (!payment) return null

    const invoiceUrl = options.invoiceUrl ?? payment.invoiceUrl
    const paidAt = options.paidAt ?? new Date()
    const splitUpdate = splitColumns(options.split)

    if (payment.status === 'paid') {
      const shouldUpdate =
        Object.keys(splitUpdate).length > 0 ||
        (invoiceUrl != null && invoiceUrl !== payment.invoiceUrl)
      if (!shouldUpdate) return payment

      const [updated] = await tx
        .update(momenuPayments)
        .set({ ...splitUpdate, invoiceUrl, updatedAt: new Date() })
        .where(eq(momenuPayments.id, payment.id))
        .returning()
      return updated ?? payment
    }

    const [updatedPayment] = await tx
      .update(momenuPayments)
      .set({
        status: 'paid',
        paidAt,
        invoiceUrl,
        failureReason: null,
        updatedAt: paidAt,
        ...splitUpdate,
      })
      .where(eq(momenuPayments.id, payment.id))
      .returning()

    if (payment.kind === 'link' && payment.paymentLinkId) {
      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.id, payment.paymentLinkId))
        .for('update')

      if (link && link.status === 'active') {
        const methodLabel = momenuMethodLabel(payment.method)
        const reference = payment.transactionId
          ? `MOM-${payment.transactionId.replace(/[^A-Za-z0-9]/g, '').slice(0, 12).toUpperCase()}`
          : `MOM-${payment.id.replace(/[^A-Za-z0-9]/g, '').slice(0, 8).toUpperCase()}`

        await tx
          .update(paymentLinks)
          .set({
            status: 'paid',
            paidAt,
            paidByName: payment.payerName ?? `Cliente ${methodLabel}`,
            paidAmountCents: payment.amountCents,
            paymentReference: reference,
            updatedAt: paidAt,
          })
          .where(eq(paymentLinks.id, link.id))
      }
    }

    return updatedPayment
  })
}

/** Atualiza só o estado do repasse (KWiK em background) de um pagamento já pago. */
export async function applyMomenuSplitUpdate(
  paymentId: string,
  split: MomenuSplit,
): Promise<MomenuPaymentRow | null> {
  const [updated] = await db
    .update(momenuPayments)
    .set({ ...splitColumns(split), updatedAt: new Date() })
    .where(and(eq(momenuPayments.id, paymentId), eq(momenuPayments.status, 'paid')))
    .returning()
  return updated ?? null
}
