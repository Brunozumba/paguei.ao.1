export const CURRENCY = 'AOA'
export const CURRENCY_LABEL = 'AOA'

/** MoMenu rejects payments below Kz 100,00. */
export const MIN_AMOUNT_CENTS = 10_000
export const MAX_AMOUNT_CENTS = 1_000_000_000

export const PAYMENT_METHODS = ['mcx', 'reference'] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed'] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export const PAYMENT_SOURCES = ['api', 'mcp', 'checkout', 'dashboard'] as const
export type PaymentSource = (typeof PAYMENT_SOURCES)[number]

export const WEBHOOK_EVENTS = [
  'payment.created',
  'payment.confirmed',
  'payment.failed',
] as const
export type WebhookEventName = (typeof WEBHOOK_EVENTS)[number]

export const LINK_TITLE_MAX_LENGTH = 80
export const LINK_DESCRIPTION_MAX_LENGTH = 280
export const PAYMENT_DESCRIPTION_MAX_LENGTH = 160
export const PAYMENT_REFERENCE_MAX_LENGTH = 120

export const API_RATE_LIMIT_PER_MINUTE = 120
export const CHECKOUT_PENDING_WINDOW_MINUTES = 10

export const METHOD_LABELS: Record<string, string> = {
  mcx: 'Multicaixa Express',
  reference: 'Referência bancária',
}

export function paymentMethodLabel(method: string): string {
  return METHOD_LABELS[method] ?? 'Pagamento'
}

export function paymentStatusLabel(status: string): string {
  if (status === 'paid') return 'Pago'
  if (status === 'failed') return 'Falhado'
  return 'Pendente'
}

export function paymentSourceLabel(source: string): string {
  if (source === 'api') return 'API'
  if (source === 'mcp') return 'MCP'
  if (source === 'checkout') return 'Checkout'
  return 'Painel'
}
