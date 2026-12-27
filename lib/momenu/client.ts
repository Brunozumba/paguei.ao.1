import { localPhone } from '@/lib/momenu/phone'
import { parseMomenuSplit, type MomenuSplit } from '@/lib/momenu/split'

const MOMENU_BASE_URL = 'https://api.momenu.online'
const REQUEST_TIMEOUT_MS = 20_000

export type MomenuErrorKind = 'config' | 'provider' | 'unknown'

export type MomenuRequestError = {
  ok: false
  kind: MomenuErrorKind
  code: string | null
  message: string
}

export type MomenuSplitRecipient = {
  iban: string
  beneficiaryName: string
  beneficiaryNif: string
  commissionPercent: number
  description: string
}

export type CreateMomenuPaymentInput = {
  paymentId: string
  amountCents: number
  phone: string
  productName: string
  split: MomenuSplitRecipient
}

export type CreatedMomenuPayment =
  | {
      ok: true
      status: 'paid' | 'pending' | 'failed'
      transactionId: string | null
      operationId: string | null
      referenceNumber: string | null
      entity: string | null
      dueDate: string | null
      invoiceUrl: string | null
      failureReason: string | null
      split: MomenuSplit | null
    }
  | MomenuRequestError

export type MomenuPaymentStatus = 'open' | 'paid' | 'failed'

export type MomenuStatusResult =
  | {
      ok: true
      status: MomenuPaymentStatus
      invoiceUrl: string | null
      paidAt: string | null
      failureReason: string | null
      split: MomenuSplit | null
    }
  | MomenuRequestError

const CONFIG_CODES = new Set([
  'MISSING_API_KEY',
  'INVALID_API_KEY',
  'DOMAIN_NOT_ALLOWED',
  'QA_NOT_ALLOWED',
  'BANK_ACCOUNT_NOT_VERIFIED',
  'INSTANT_WITHDRAW_REQUIRED',
  'WEBHOOK_REQUIRED',
  'FE_CONFIG_REQUIRED',
  'ACCOUNT_DISABLED',
  'EMAIL_VERIFICATION_REQUIRED',
  'GENERATED_API_KEY_REQUIRED',
  'SPLIT_NOT_SUPPORTED',
  'SPLIT_BENEFICIARY_REQUIRED',
  'SPLIT_DESCRIPTION_REQUIRED',
])

const ERROR_MESSAGES: Record<string, string> = {
  BELOW_MINIMUM: 'O valor mínimo é Kz 100,00.',
  INVALID_AMOUNT: 'Valor inválido. Usa um valor em Kwanzas.',
  AMOUNT_MISMATCH: 'O valor do pagamento não confere. Tenta novamente.',
  MISSING_PHONE: 'Indica um número de telefone angolano válido.',
  INVALID_PHONE: 'Indica um número de telefone angolano válido.',
  MISSING_PRODUCTS: 'Não foi possível preparar o pagamento. Tenta novamente.',
  INVALID_PRODUCT: 'Não foi possível preparar o pagamento. Tenta novamente.',
  MISSING_API_KEY: 'O motor de pagamento ainda não está configurado.',
  INVALID_API_KEY: 'A chave do motor de pagamento não é válida.',
  DOMAIN_NOT_ALLOWED: 'O domínio desta aplicação não está autorizado na MoMenu.',
  QA_NOT_ALLOWED: 'O modo de teste não está disponível para esta chave da MoMenu.',
  BANK_ACCOUNT_NOT_VERIFIED:
    'A conta bancária da MoMenu ainda não está verificada. Contacta o suporte.',
  INSTANT_WITHDRAW_REQUIRED: 'A configuração de pagamento está incompleta na MoMenu.',
  WEBHOOK_REQUIRED: 'Falta configurar o URL de webhook na conta MoMenu.',
  FE_CONFIG_REQUIRED: 'A facturação electrónica não está activa na conta MoMenu.',
  SPLIT_NOT_SUPPORTED:
    'O split ainda não está activo na conta MoMenu do Paguei. Contacta o suporte.',
  SPLIT_INVALID_IBAN:
    'O IBAN de recebimento não é válido. Corrige-o na tua conta e tenta novamente.',
  SPLIT_INVALID_VALUE: 'A comissão configurada não é aceite pela MoMenu.',
  SPLIT_LEG_BELOW_MINIMUM:
    'O valor é demasiado baixo para o split. O mínimo é Kz 2.600,00.',
  SPLIT_BENEFICIARY_REQUIRED:
    'Faltam o nome e o NIF do beneficiário para o split. Atualiza-os na tua conta.',
  SPLIT_DESCRIPTION_REQUIRED:
    'A configuração do split está incompleta na MoMenu. Contacta o suporte.',
  RATE_LIMIT_EXCEEDED: 'Demasiados pedidos. Aguarda alguns segundos e tenta novamente.',
  PAYMENT_RATE_LIMIT_EXCEEDED:
    'Demasiados pedidos de pagamento. Aguarda alguns segundos e tenta novamente.',
  INTERNAL_ERROR: 'O motor de pagamento está com dificuldades. Tenta novamente.',
}

const FALLBACK_ERROR = 'Não foi possível concluir o pagamento agora. Tenta novamente.'
const NETWORK_ERROR =
  'Não foi possível contactar o motor de pagamento. Verifica a ligação e tenta novamente.'
const UNKNOWN_ERROR =
  'O motor de pagamento devolveu uma resposta inesperada. Tenta novamente.'

type JsonObject = Record<string, unknown>

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

function centsToKz(cents: number): number {
  return Math.round(cents) / 100
}

export function isMomenuConfigured(): boolean {
  return Boolean(process.env.MOMENU_API_KEY?.trim())
}

export function isMomenuWebhookConfigured(): boolean {
  return Boolean(process.env.MOMENU_WEBHOOK_SECRET?.trim())
}

export function isMomenuQaMode(): boolean {
  const mode = process.env.MOMENU_ENV?.trim().toLowerCase()
  const flag = process.env.MOMENU_QA_MODE?.trim().toLowerCase()
  return mode === 'qa' || mode === 'test' || flag === 'true' || flag === '1'
}

function buildHeaders(idempotencyKey?: string): HeadersInit | null {
  const apiKey = process.env.MOMENU_API_KEY?.trim()
  if (!apiKey) return null

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'x-api-key': apiKey,
  }
  if (isMomenuQaMode()) headers['x-env-qa'] = 'true'
  if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey
  return headers
}

function configError(): MomenuRequestError {
  return {
    ok: false,
    kind: 'config',
    code: 'MISSING_API_KEY',
    message: ERROR_MESSAGES.MISSING_API_KEY,
  }
}

async function readJson(response: Response): Promise<JsonObject | null> {
  try {
    const parsed: unknown = await response.json()
    return isObject(parsed) ? parsed : null
  } catch {
    return null
  }
}

function errorFromResponse(
  scope: string,
  status: number,
  body: JsonObject | null,
): MomenuRequestError {
  const code = body ? asString(body.code) : null
  console.error(`[momenu] ${scope} failed`, {
    status,
    code,
    error: body ? asString(body.error) : null,
  })

  const mapped =
    (code && ERROR_MESSAGES[code]) ||
    (status === 402
      ? 'O pagamento foi recusado. Confirma o saldo e o número e tenta novamente.'
      : status === 429
        ? ERROR_MESSAGES.RATE_LIMIT_EXCEEDED
        : status >= 500
          ? ERROR_MESSAGES.INTERNAL_ERROR
          : null)

  if (mapped) {
    const kind: MomenuErrorKind =
      code && CONFIG_CODES.has(code) ? 'config' : status >= 500 ? 'unknown' : 'provider'
    return { ok: false, kind, code, message: mapped }
  }

  return { ok: false, kind: 'provider', code, message: FALLBACK_ERROR }
}

async function momenuFetch(
  scope: string,
  path: string,
  init: RequestInit,
): Promise<{ ok: true; response: Response } | MomenuRequestError> {
  try {
    const response = await fetch(`${MOMENU_BASE_URL}${path}`, {
      ...init,
      cache: 'no-store',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    return { ok: true, response }
  } catch (error) {
    console.error(`[momenu] ${scope} network error`, error)
    return { ok: false, kind: 'unknown', code: null, message: NETWORK_ERROR }
  }
}

function buildPaymentBody(input: CreateMomenuPaymentInput, includePhoneInPaymentInfo: boolean) {
  const amount = centsToKz(input.amountCents)
  const productName = input.productName.trim().slice(0, 120) || 'Pagamento Paguei'
  return {
    paymentInfo: includePhoneInPaymentInfo
      ? { amount, phoneNumber: input.phone }
      : { amount },
    products: [
      {
        id: input.paymentId,
        productName,
        productPrice: amount,
        productQuantity: 1,
      },
    ],
    customer: { phone: localPhone(input.phone) },
    instantWithdraw: true,
    split: true,
    iban: input.split.iban,
    isPercent: true,
    value: input.split.commissionPercent,
    beneficiaryName: input.split.beneficiaryName,
    beneficiaryNif: input.split.beneficiaryNif,
    description: input.split.description,
    merchantReferenceId: input.paymentId,
    externalReference: input.paymentId,
  }
}

export async function createMomenuMcxPayment(
  input: CreateMomenuPaymentInput,
): Promise<CreatedMomenuPayment> {
  const headers = buildHeaders(input.paymentId)
  if (!headers) return configError()

  const result = await momenuFetch('mcx', '/api/payment/mcx', {
    method: 'POST',
    headers,
    body: JSON.stringify(buildPaymentBody(input, true)),
  })
  if (!result.ok) return result
  const response = result.response

  const body = await readJson(response)
  if (!response.ok) return errorFromResponse('mcx', response.status, body)
  if (!body) return { ok: false, kind: 'unknown', code: null, message: UNKNOWN_ERROR }

  const transactionId = asString(body.transactionId)
  if (!transactionId) {
    console.error('[momenu] mcx response without transactionId', body)
    return { ok: false, kind: 'unknown', code: null, message: UNKNOWN_ERROR }
  }

  const declared = asString(body.status)?.toLowerCase() ?? null
  const invoiceUrl = asString(body.invoiceUrl)
  const split = parseMomenuSplit(body.split)

  if (declared === 'paid') {
    return {
      ok: true,
      status: 'paid',
      transactionId,
      operationId: asString(body.operationId),
      referenceNumber: null,
      entity: null,
      dueDate: null,
      invoiceUrl,
      failureReason: null,
      split,
    }
  }
  if (declared === 'failed' || declared === 'cancelled' || declared === 'expired') {
    return {
      ok: true,
      status: 'failed',
      transactionId,
      operationId: asString(body.operationId),
      referenceNumber: null,
      entity: null,
      dueDate: null,
      invoiceUrl,
      failureReason: asString(body.failureReason) ?? declared,
      split,
    }
  }

  // The POST response can say pending while the customer still authorizes in
  // the bank app, so read the stored order state once to know where it stands.
  const check = await getMomenuPaymentStatus(transactionId)
  if (check.ok && check.status === 'paid') {
    return {
      ok: true,
      status: 'paid',
      transactionId,
      operationId: asString(body.operationId),
      referenceNumber: null,
      entity: null,
      dueDate: null,
      invoiceUrl: invoiceUrl ?? check.invoiceUrl,
      failureReason: null,
      split: check.split ?? split,
    }
  }
  if (check.ok && check.status === 'failed') {
    return {
      ok: true,
      status: 'failed',
      transactionId,
      operationId: asString(body.operationId),
      referenceNumber: null,
      entity: null,
      dueDate: null,
      invoiceUrl,
      failureReason: check.failureReason ?? 'failed',
      split: check.split ?? split,
    }
  }

  return {
    ok: true,
    status: 'pending',
    transactionId,
    operationId: asString(body.operationId),
    referenceNumber: null,
    entity: null,
    dueDate: null,
    invoiceUrl,
    failureReason: null,
    split: split ?? (check.ok ? check.split : null),
  }
}

export async function createMomenuReferencePayment(
  input: CreateMomenuPaymentInput,
): Promise<CreatedMomenuPayment> {
  const headers = buildHeaders(input.paymentId)
  if (!headers) return configError()

  const result = await momenuFetch('reference', '/api/payment/reference', {
    method: 'POST',
    headers,
    body: JSON.stringify(buildPaymentBody(input, false)),
  })
  if (!result.ok) return result
  const response = result.response

  const body = await readJson(response)
  if (!response.ok) return errorFromResponse('reference', response.status, body)
  if (!body) return { ok: false, kind: 'unknown', code: null, message: UNKNOWN_ERROR }

  const transactionId = asString(body.transactionId)
  const referenceNumber = asString(body.referenceNumber)
  const entity = asString(body.entity)
  if (!transactionId || !referenceNumber || !entity) {
    console.error('[momenu] reference response incomplete', body)
    return { ok: false, kind: 'unknown', code: null, message: UNKNOWN_ERROR }
  }

  return {
    ok: true,
    status: 'pending',
    transactionId,
    operationId: asString(body.operationId),
    referenceNumber,
    entity,
    dueDate: asString(body.dueDate),
    invoiceUrl: asString(body.invoiceUrl),
    failureReason: null,
    split: parseMomenuSplit(body.split),
  }
}

export async function getMomenuPaymentStatus(
  transactionId: string,
): Promise<MomenuStatusResult> {
  const headers = buildHeaders()
  if (!headers) return configError()

  const result = await momenuFetch(
    'status',
    `/api/payment/status/${encodeURIComponent(transactionId)}`,
    { method: 'GET', headers },
  )
  if (!result.ok) return result
  const response = result.response

  const body = await readJson(response)
  if (!response.ok) return errorFromResponse('status', response.status, body)
  if (!body) return { ok: false, kind: 'unknown', code: null, message: UNKNOWN_ERROR }

  const raw = asString(body.status)?.toLowerCase() ?? ''
  const status: MomenuPaymentStatus =
    raw === 'paid' || raw === 'success'
      ? 'paid'
      : raw === 'failed' || raw === 'cancelled' || raw === 'expired'
        ? 'failed'
        : 'open'

  return {
    ok: true,
    status,
    invoiceUrl: asString(body.invoiceUrl),
    paidAt: asString(body.paidAt),
    failureReason: asString(body.failureReason),
    split: parseMomenuSplit(body.split),
  }
}
