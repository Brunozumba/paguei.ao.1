import { and, desc, eq, gte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { momenuPayments, paymentLinks, profiles, user } from '@/lib/db/schema'
import { luandaDayKey } from '@/lib/paguei/format'
import type { ReceivedPaymentRow } from '@/lib/paguei/types'

export type PaymentLinkRow = typeof paymentLinks.$inferSelect

export function startOfLuandaMonth(now: Date = new Date()): Date {
  const [year, month] = luandaDayKey(now).split('-')
  // Angola (WAT) is UTC+1 all year round, with no daylight saving time.
  return new Date(`${year}-${month}-01T00:00:00+01:00`)
}

export async function getMonthTotals(userId: string) {
  const [row] = await db
    .select({
      grossCents: sql<number>`coalesce(sum(${momenuPayments.amountCents}), 0)`.mapWith(Number),
      momenuFeeCents: sql<number>`coalesce(sum(${momenuPayments.feeCents}), 0)`.mapWith(Number),
      pagueiFeeCents: sql<number>`coalesce(sum(${momenuPayments.platformFeeCents}), 0)`.mapWith(
        Number,
      ),
      receivedCents: sql<number>`coalesce(sum(${momenuPayments.beneficiaryCents}), 0)`.mapWith(
        Number,
      ),
      count: sql<number>`count(*)`.mapWith(Number),
    })
    .from(momenuPayments)
    .where(
      and(
        eq(momenuPayments.userId, userId),
        eq(momenuPayments.status, 'paid'),
        gte(momenuPayments.paidAt, startOfLuandaMonth()),
      ),
    )

  return {
    grossCents: row?.grossCents ?? 0,
    momenuFeeCents: row?.momenuFeeCents ?? 0,
    pagueiFeeCents: row?.pagueiFeeCents ?? 0,
    receivedCents: row?.receivedCents ?? 0,
    count: row?.count ?? 0,
  }
}

export async function getReceivedPayments(
  userId: string,
  options: { limit?: number } = {},
): Promise<ReceivedPaymentRow[]> {
  const { limit = 100 } = options

  const rows = await db
    .select({
      id: momenuPayments.id,
      linkTitle: paymentLinks.title,
      method: momenuPayments.method,
      amountCents: momenuPayments.amountCents,
      feeCents: momenuPayments.feeCents,
      netCents: momenuPayments.netCents,
      platformFeeCents: momenuPayments.platformFeeCents,
      beneficiaryCents: momenuPayments.beneficiaryCents,
      splitStatus: momenuPayments.splitStatus,
      splitReason: momenuPayments.splitReason,
      platformInvoiceUrl: momenuPayments.platformInvoiceUrl,
      invoiceUrl: momenuPayments.invoiceUrl,
      transactionId: momenuPayments.transactionId,
      referenceNumber: momenuPayments.referenceNumber,
      phoneNumber: momenuPayments.phoneNumber,
      paidAt: momenuPayments.paidAt,
    })
    .from(momenuPayments)
    .leftJoin(paymentLinks, eq(paymentLinks.id, momenuPayments.paymentLinkId))
    .where(and(eq(momenuPayments.userId, userId), eq(momenuPayments.status, 'paid')))
    .orderBy(desc(momenuPayments.paidAt), desc(momenuPayments.createdAt))
    .limit(limit)

  return rows.map((row) => ({
    ...row,
    amountCents: Number(row.amountCents),
    feeCents: row.feeCents == null ? null : Number(row.feeCents),
    netCents: row.netCents == null ? null : Number(row.netCents),
    platformFeeCents: row.platformFeeCents == null ? null : Number(row.platformFeeCents),
    beneficiaryCents: row.beneficiaryCents == null ? null : Number(row.beneficiaryCents),
  }))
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
