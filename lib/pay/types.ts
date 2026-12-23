export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string }

export type PaymentApiObject = {
  id: string
  object: 'payment'
  status: string
  method: string
  amount: number
  amountCents: number
  currency: 'AOA'
  description: string
  reference: string | null
  phone: string
  customer: {
    name: string | null
    nif: string | null
    email: string | null
  }
  metadata: Record<string, unknown> | null
  paymentLinkId: string | null
  source: string
  bankReference: {
    entity: string
    referenceNumber: string
    dueDate: string | null
  } | null
  invoiceUrl: string | null
  failureReason: string | null
  paidAt: string | null
  createdAt: string
}

export type LinkApiObject = {
  id: string
  object: 'payment_link'
  title: string
  description: string | null
  amount: number | null
  amountCents: number | null
  currency: 'AOA'
  status: string
  url: string
  createdAt: string
}

export type CheckoutSummary = {
  id: string
  status: string
  method: string
  amountCents: number
  description: string
  entity: string | null
  referenceNumber: string | null
  dueDate: string | null
  invoiceUrl: string | null
  failureReason: string | null
  paidAt: string | null
}
