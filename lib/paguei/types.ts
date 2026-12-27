export type LinkStatus = 'active' | 'paid' | 'cancelled'

export type LinkSummary = {
  id: string
  slug: string
  title: string
  description: string | null
  amountCents: number | null
  status: LinkStatus
  createdAt: string
  paidAt: string | null
  paidAmountCents: number | null
  paidByName: string | null
  path: string
}

export type MomenuMethod = 'mcx' | 'reference'
export type MomenuPaymentStatus = 'pending' | 'paid' | 'failed'
export type SplitStatus = 'pending' | 'processing' | 'completed' | 'partial' | 'failed'

export type PaymentSplitSummary = {
  splitStatus: string | null
  feeCents: number | null
  netCents: number | null
  platformFeeCents: number | null
  beneficiaryCents: number | null
  splitReason: string | null
  platformInvoiceUrl: string | null
}

export type PaymentIntentSummary = {
  id: string
  method: MomenuMethod
  status: MomenuPaymentStatus
  amountCents: number
  phoneNumber: string
  transactionId: string | null
  referenceNumber: string | null
  entity: string | null
  dueDate: string | null
  invoiceUrl: string | null
  failureReason: string | null
  paidAt: string | null
  split: PaymentSplitSummary | null
}

export type ReceivedPaymentRow = {
  id: string
  linkTitle: string | null
  method: string
  amountCents: number
  feeCents: number | null
  netCents: number | null
  platformFeeCents: number | null
  beneficiaryCents: number | null
  splitStatus: string | null
  splitReason: string | null
  platformInvoiceUrl: string | null
  invoiceUrl: string | null
  transactionId: string | null
  referenceNumber: string | null
  phoneNumber: string
  paidAt: Date | null
}

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string }
