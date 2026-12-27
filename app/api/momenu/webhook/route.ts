import { createHmac, timingSafeEqual } from 'node:crypto'
import { revalidatePath } from 'next/cache'
import { NextResponse } from 'next/server'
import { eq, inArray, or } from 'drizzle-orm'
import { db } from '@/lib/db'
import { momenuPayments, momenuWebhookEvents, paymentLinks } from '@/lib/db/schema'
import { parseMomenuSplit } from '@/lib/momenu/split'
import {
  applyMomenuPaymentConfirmation,
  markMomenuPaymentFailed,
} from '@/lib/momenu/settle'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const TIMESTAMP_TOLERANCE_MS = 5 * 60 * 1000

type WebhookPayload = Record<string, unknown>

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

function verifySignature(
  secret: string,
  timestamp: string,
  signature: string,
  rawBody: string,
): boolean {
  const expected = createHmac('sha256', secret)
    .update(`${timestamp}.`)
    .update(rawBody, 'utf8')
    .digest('hex')

  const expectedBuffer = Buffer.from(expected, 'utf8')
  const receivedBuffer = Buffer.from(signature.toLowerCase(), 'utf8')
  if (expectedBuffer.length !== receivedBuffer.length) return false
  return timingSafeEqual(expectedBuffer, receivedBuffer)
}

async function findPayment(payload: WebhookPayload) {
  const externalReference = asString(payload.externalReference)
  if (externalReference) {
    const [byReference] = await db
      .select()
      .from(momenuPayments)
      .where(eq(momenuPayments.id, externalReference))
      .limit(1)
    if (byReference) return byReference
  }

  const candidates = Array.from(
    new Set(
      [asString(payload.merchantTransactionId), asString(payload.operationId)].filter(
        (value): value is string => Boolean(value),
      ),
    ),
  )
  if (candidates.length === 0) return null

  const [match] = await db
    .select()
    .from(momenuPayments)
    .where(
      or(
        inArray(momenuPayments.transactionId, candidates),
        inArray(momenuPayments.operationId, candidates),
      ),
    )
    .limit(1)

  return match ?? null
}

async function revalidatePaymentViews(kind: string, paymentLinkId: string | null) {
  if (kind === 'link' && paymentLinkId) {
    const [link] = await db
      .select({ slug: paymentLinks.slug })
      .from(paymentLinks)
      .where(eq(paymentLinks.id, paymentLinkId))
      .limit(1)
    if (link) revalidatePath(`/pagar/${link.slug}`)
  }

  revalidatePath('/app')
  revalidatePath('/app/recebimentos')
  revalidatePath('/app/receber')
}

async function processEvent(
  payload: WebhookPayload,
  webhookId: string,
  rawBody: string,
) {
  const event = asString(payload.event)
  const operationStatus = asString(
    typeof payload.operationStatus === 'number'
      ? String(payload.operationStatus)
      : payload.operationStatus,
  )
  const merchantTransactionId = asString(payload.merchantTransactionId)
  const invoiceUrl = asString(payload.invoiceUrl)
  const split = parseMomenuSplit(payload.split)

  const record = async (paymentId: string | null) => {
    await db
      .insert(momenuWebhookEvents)
      .values({
        id: webhookId,
        event: event ?? `operation.${operationStatus ?? 'unknown'}`,
        transactionId: merchantTransactionId,
        paymentId,
        payload: rawBody.slice(0, 20_000),
      })
      .onConflictDoNothing()
  }

  if (payload.test === true || event === 'webhook.test' || operationStatus === 'test') {
    await record(null)
    return
  }

  const payment = await findPayment(payload)
  if (!payment) {
    console.warn('[momenu:webhook] payment not found', {
      event,
      operationStatus,
      merchantTransactionId,
    })
    await record(null)
    return
  }

  if (event === 'invoice.created') {
    if (invoiceUrl && payment.status === 'paid' && invoiceUrl !== payment.invoiceUrl) {
      await db
        .update(momenuPayments)
        .set({ invoiceUrl, updatedAt: new Date() })
        .where(eq(momenuPayments.id, payment.id))
      await revalidatePaymentViews(payment.kind, payment.paymentLinkId)
    }
    await record(payment.id)
    return
  }

  if (event === 'payment.confirmed' || operationStatus === '1') {
    await applyMomenuPaymentConfirmation(payment.id, { invoiceUrl, split })
    await revalidatePaymentViews(payment.kind, payment.paymentLinkId)
    await record(payment.id)
    return
  }

  if (operationStatus && ['3', '4', '5'].includes(operationStatus)) {
    await markMomenuPaymentFailed(payment.id, `operation_${operationStatus}`)
    await record(payment.id)
    return
  }

  console.warn('[momenu:webhook] unhandled event', { event, operationStatus })
  await record(payment.id)
}

export async function POST(request: Request) {
  const secret = process.env.MOMENU_WEBHOOK_SECRET?.trim()
  if (!secret) {
    return NextResponse.json(
      { received: false, error: 'webhook_not_configured' },
      { status: 503 },
    )
  }

  const rawBody = await request.text()
  const timestamp = request.headers.get('x-webhook-timestamp') ?? ''
  const signature = request.headers.get('x-webhook-signature') ?? ''
  const webhookId = request.headers.get('x-webhook-id') ?? ''

  if (!timestamp || !signature || !webhookId) {
    return NextResponse.json({ received: false, error: 'missing_headers' }, { status: 401 })
  }

  const sentAt = Date.parse(timestamp)
  if (!Number.isFinite(sentAt) || Math.abs(Date.now() - sentAt) > TIMESTAMP_TOLERANCE_MS) {
    return NextResponse.json({ received: false, error: 'stale_timestamp' }, { status: 401 })
  }

  if (!verifySignature(secret, timestamp, signature, rawBody)) {
    return NextResponse.json({ received: false, error: 'invalid_signature' }, { status: 401 })
  }

  let payload: unknown
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ received: false, error: 'invalid_json' }, { status: 400 })
  }

  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return NextResponse.json({ received: false, error: 'invalid_payload' }, { status: 400 })
  }

  try {
    await processEvent(payload as WebhookPayload, webhookId, rawBody)
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('[momenu:webhook] processing failed', error)
    return NextResponse.json({ received: false }, { status: 500 })
  }
}
