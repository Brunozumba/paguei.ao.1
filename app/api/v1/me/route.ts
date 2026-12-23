import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { merchants } from '@/lib/db/schema'
import { apiJson, runApiHandler } from '@/lib/pay/api-auth'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  return runApiHandler(request, async (ctx) => {
    const [merchant] = await db
      .select()
      .from(merchants)
      .where(eq(merchants.userId, ctx.userId))
      .limit(1)

    return apiJson({
      object: 'merchant',
      id: merchant?.id ?? null,
      name: merchant?.name ?? null,
      handle: merchant?.handle ?? null,
      environment: 'live',
      publishableKey: ctx.publishableKey,
      apiKeyName: ctx.keyName,
      createdAt: merchant?.createdAt.toISOString() ?? null,
    })
  })
}
