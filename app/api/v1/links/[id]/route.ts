import { apiError, apiJson, runApiHandler } from '@/lib/pay/api-auth'
import { getLinkForUser, serializeLink } from '@/lib/pay/links'
import { baseUrlFromRequest } from '@/lib/pay/url'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  const baseUrl = baseUrlFromRequest(request)
  return runApiHandler(request, async (ctx) => {
    const link = await getLinkForUser(ctx.userId, id)
    if (!link) {
      return apiError(404, 'LINK_NOT_FOUND', 'Cobrança não encontrada.')
    }
    return apiJson(serializeLink(link, baseUrl))
  })
}
