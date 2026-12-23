import type { PaymentRow } from './payments'
import type { CheckoutSummary } from './types'

export function toCheckoutSummary(row: PaymentRow): CheckoutSummary {
  return {
    id: row.id,
    status: row.status,
    method: row.method,
    amountCents: Number(row.amountCents),
    description: row.description,
    entity: row.entity,
    referenceNumber: row.referenceNumber,
    dueDate: row.dueDate,
    invoiceUrl: row.invoiceUrl,
    failureReason: row.failureReason,
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
  }
}
