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

export type TransferReceipt = {
  reference: string
  amountCents: number
  recipientName: string
  recipientTag: string
  recipientKind: 'paguei' | 'external'
  note: string | null
  createdAt: string
  newBalanceCents: number
}

export type PayReceipt = {
  reference: string
  amountCents: number
  title: string
  recipientName: string
  recipientTag: string
  paidAt: string
  newBalanceCents: number
  linkPath: string
}

export type MomenuMethod = 'mcx' | 'reference'
export type MomenuPaymentKind = 'topup' | 'link'
export type MomenuPaymentStatus = 'pending' | 'paid' | 'failed'

export type PaymentIntentSummary = {
  id: string
  kind: MomenuPaymentKind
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
  newBalanceCents: number | null
}

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string }
