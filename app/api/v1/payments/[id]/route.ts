import { apiError, apiJson, runApiHandler } from '@/lib/pay/api-auth'
import { getPaymentForUser, serializePayment } from '@/lib/pay/payments'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  return runApiHandler(request, async (ctx) => {
    const payment = await getPaymentForUser(ctx.userId, id)
    if (!payment) {
      return apiError(404, 'PAYMENT_NOT_FOUND', 'Pagamento não encontrado.')
    }
    return apiJson(serializePayment(payment))
  })
}
