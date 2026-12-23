import { apiError, apiJson, runApiHandler } from '@/lib/pay/api-auth'
import { createLinkForUser, listLinksForUser, serializeLink } from '@/lib/pay/links'
import { baseUrlFromRequest } from '@/lib/pay/url'
import { validateLinkPayload } from '@/lib/pay/validate'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const baseUrl = baseUrlFromRequest(request)
  return runApiHandler(request, async (ctx) => {
    let raw: unknown
    try {
      raw = await request.json()
    } catch {
      return apiError(400, 'INVALID_JSON', 'O corpo do pedido tem de ser JSON válido.')
    }

    const parsed = validateLinkPayload(raw)
    if (!parsed.ok) return apiError(400, parsed.code, parsed.message)

    try {
      const row = await createLinkForUser(ctx.userId, parsed.data)
      return apiJson(serializeLink(row, baseUrl), 201)
    } catch (error) {
      console.error('[pay:api] create link failed', error)
      return apiError(500, 'LINK_CREATE_FAILED', 'Não foi possível criar a cobrança.')
    }
  })
}

export async function GET(request: Request) {
  const baseUrl = baseUrlFromRequest(request)
  return runApiHandler(request, async (ctx) => {
    const links = await listLinksForUser(ctx.userId)
    return apiJson({
      object: 'list',
      data: links.map((link) => serializeLink(link, baseUrl)),
    })
  })
}
