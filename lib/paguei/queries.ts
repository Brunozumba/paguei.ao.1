import { and, desc, eq, gte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { paymentLinks, profiles, transactions, user } from '@/lib/db/schema'
import { luandaDayKey } from '@/lib/paguei/format'

export type TransactionRow = typeof transactions.$inferSelect
export type PaymentLinkRow = typeof paymentLinks.$inferSelect
export type TransactionFilter = 'all' | 'in' | 'out'

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  welcome_bonus: 'Bónus de boas-vindas',
  topup: 'Carregamento',
  transfer: 'Transferência',
  payment_link: 'Link de pagamento',
}

export function startOfLuandaMonth(now: Date = new Date()): Date {
  const [year, month] = luandaDayKey(now).split('-')
  // Angola (WAT) is UTC+1 all year round, with no daylight saving time.
  return new Date(`${year}-${month}-01T00:00:00+01:00`)
}

export async function getMonthTotals(userId: string) {
  const [row] = await db
    .select({
      inCents: sql<number>`coalesce(sum(case when ${transactions.direction} = 'in' then ${transactions.amountCents} else 0 end), 0)`.mapWith(
        Number,
      ),
      outCents: sql<number>`coalesce(sum(case when ${transactions.direction} = 'out' then ${transactions.amountCents} else 0 end), 0)`.mapWith(
        Number,
      ),
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(transactions)
    .where(
      and(
        eq(transactions.userId, userId),
        gte(transactions.createdAt, startOfLuandaMonth()),
      ),
    )

  return {
    inCents: row?.inCents ?? 0,
    outCents: row?.outCents ?? 0,
    count: row?.count ?? 0,
  }
}

export async function getTransactions(
  userId: string,
  options: { filter?: TransactionFilter; limit?: number } = {},
): Promise<TransactionRow[]> {
  const { filter = 'all', limit = 100 } = options
  const conditions = [eq(transactions.userId, userId)]
  if (filter === 'in' || filter === 'out') {
    conditions.push(eq(transactions.direction, filter))
  }

  return db
    .select()
    .from(transactions)
    .where(and(...conditions))
    .orderBy(desc(transactions.createdAt), desc(transactions.id))
    .limit(limit)
}

export async function getLinksForUser(userId: string): Promise<PaymentLinkRow[]> {
  return db
    .select()
    .from(paymentLinks)
    .where(eq(paymentLinks.userId, userId))
    .orderBy(desc(paymentLinks.createdAt))
}

export async function getLinkBySlug(slug: string): Promise<PaymentLinkRow | null> {
  const [link] = await db
    .select()
    .from(paymentLinks)
    .where(eq(paymentLinks.slug, slug))
    .limit(1)
  return link ?? null
}

export type PublicLinkView = {
  link: PaymentLinkRow
  owner: {
    name: string
    tag: string
    joinedAt: Date
  }
}

export async function getPublicLink(slug: string): Promise<PublicLinkView | null> {
  const link = await getLinkBySlug(slug)
  if (!link) return null

  const [owner] = await db
    .select({
      name: user.name,
      tag: profiles.tag,
      joinedAt: profiles.createdAt,
    })
    .from(user)
    .innerJoin(profiles, eq(profiles.userId, user.id))
    .where(eq(user.id, link.userId))
    .limit(1)

  if (!owner) return null

  return { link, owner }
}
