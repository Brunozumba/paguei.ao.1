import { cache } from 'react'
import { and, desc, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { merchants, payLinks, payPayments } from '@/lib/db/schema'
import { generateLinkId, generateLinkSlug } from './ids'
import type { LinkApiObject } from './types'

export type LinkRow = typeof payLinks.$inferSelect

export type LinkWithStats = LinkRow & {
  paidCount: number
  paidTotalCents: number
  pendingCount: number
}

export function serializeLink(row: LinkRow, baseUrl: string): LinkApiObject {
  const amountCents = row.amountCents != null ? Number(row.amountCents) : null
  return {
    id: row.id,
    object: 'payment_link',
    title: row.title,
    description: row.description,
    amount: amountCents != null ? amountCents / 100 : null,
    amountCents,
    currency: 'AOA',
    status: row.status,
    url: `${baseUrl}/pagar/${row.slug}`,
    createdAt: row.createdAt.toISOString(),
  }
}

export async function createLinkForUser(
  userId: string,
  input: { title: string; description?: string | null; amountCents?: number | null },
): Promise<LinkRow> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const [created] = await db
      .insert(payLinks)
      .values({
        id: generateLinkId(),
        userId,
        slug: generateLinkSlug(10),
        title: input.title,
        description: input.description?.trim() || null,
        amountCents: input.amountCents ?? null,
      })
      .onConflictDoNothing()
      .returning()
    if (created) return created
  }
  throw new Error('link_create_failed')
}

export const getLinkBySlug = cache(async (slug: string): Promise<LinkRow | null> => {
  const [row] = await db.select().from(payLinks).where(eq(payLinks.slug, slug)).limit(1)
  return row ?? null
})

export const getCheckoutLink = cache(
  async (slug: string): Promise<{ link: LinkRow; merchantName: string } | null> => {
    const [row] = await db
      .select({ link: payLinks, merchantName: merchants.name })
      .from(payLinks)
      .leftJoin(merchants, eq(merchants.userId, payLinks.userId))
      .where(eq(payLinks.slug, slug))
      .limit(1)
    if (!row) return null
    return { link: row.link, merchantName: row.merchantName ?? 'Paguei' }
  },
)

export async function getLinkForUser(userId: string, linkId: string): Promise<LinkRow | null> {
  const [row] = await db
    .select()
    .from(payLinks)
    .where(and(eq(payLinks.userId, userId), eq(payLinks.id, linkId)))
    .limit(1)
  return row ?? null
}

export async function listLinksForUser(userId: string): Promise<LinkWithStats[]> {
  const rows = await db
    .select({
      link: payLinks,
      paidCount: sql<number>`count(${payPayments.id}) filter (where ${payPayments.status} = 'paid')::int`,
      paidTotalCents: sql<string>`coalesce(sum(${payPayments.amountCents}) filter (where ${payPayments.status} = 'paid'), 0)::text`,
      pendingCount: sql<number>`count(${payPayments.id}) filter (where ${payPayments.status} = 'pending')::int`,
    })
    .from(payLinks)
    .leftJoin(payPayments, eq(payPayments.linkId, payLinks.id))
    .where(eq(payLinks.userId, userId))
    .groupBy(payLinks.id)
    .orderBy(desc(payLinks.createdAt))

  return rows.map((row) => ({
    ...row.link,
    paidCount: Number(row.paidCount ?? 0),
    paidTotalCents: Number(row.paidTotalCents ?? 0),
    pendingCount: Number(row.pendingCount ?? 0),
  }))
}
