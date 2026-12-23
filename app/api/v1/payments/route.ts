import { isMomenuConfigured } from '@/lib/momenu/client'
import { apiError, apiJson, runApiHandler } from '@/lib/pay/api-auth'
import { createPayment, listPaymentsForUser, serializePayment } from '@/lib/pay/payments'
import { validatePaymentPayload } from '@/lib/pay/validate'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  return runApiHandler(request, async (ctx) => {
    let raw: unknown
    try {
      raw = await request.json()
    } catch {
      return apiError(400, 'INVALID_JSON', 'O corpo do pedido tem de ser JSON válido.')
    }

    const parsed = validatePaymentPayload(raw, request.headers.get('idempotency-key'))
    if (!parsed.ok) return apiError(400, parsed.code, parsed.message)

    if (!isMomenuConfigured()) {
      return apiError(
        503,
        'PAYMENT_ENGINE_NOT_CONFIGURED',
        'O motor Multicaixa ainda não está configurado na plataforma.',
      )
    }

    const result = await createPayment({
      userId: ctx.userId,
      apiKeyId: ctx.apiKeyId,
      source: 'api',
      method: parsed.data.method,
      amountCents: parsed.data.amountCents,
      phone: parsed.data.phone,
      description: parsed.data.description,
      reference: parsed.data.reference,
      customer: parsed.data.customer,
      metadata: parsed.data.metadata,
      idempotencyKey: parsed.data.idempotencyKey,
    })

    if (!result.ok) {
      const status = result.kind === 'config' ? 503 : result.kind === 'provider' ? 402 : 502
      return apiError(status, result.code, result.error)
    }

    const body = serializePayment(result.payment)
    if (result.replayed) {
      return apiJson(body, 200, { 'Idempotency-Replayed': 'true' })
    }
    return apiJson(body, 201)
  })
}

export async function GET(request: Request) {
  return runApiHandler(request, async (ctx) => {
    const url = new URL(request.url)
    const status = url.searchParams.get('status')
    if (status && !['pending', 'paid', 'failed'].includes(status)) {
      return apiError(400, 'INVALID_FILTER', 'status aceita pending, paid ou failed.')
    }
    const rawLimit = url.searchParams.get('limit')
    let limit = 20
    if (rawLimit) {
      const parsed = Number(rawLimit)
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        return apiError(400, 'INVALID_LIMIT', 'limit tem de ser um inteiro entre 1 e 100.')
      }
      limit = parsed
    }

    const rows = await listPaymentsForUser(ctx.userId, { status, limit })
    return apiJson({
      object: 'list',
      data: rows.map(serializePayment),
      hasMore: rows.length === limit,
    })
  })
}
