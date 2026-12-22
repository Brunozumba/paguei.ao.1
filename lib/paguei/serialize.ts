import type { paymentLinks } from '@/lib/db/schema'
import type { LinkStatus, LinkSummary } from '@/lib/paguei/types'

export function serializeLink(link: typeof paymentLinks.$inferSelect): LinkSummary {
  return {
    id: link.id,
    slug: link.slug,
    title: link.title,
    description: link.description,
    amountCents: link.amountCents,
    status: link.status as LinkStatus,
    createdAt: link.createdAt.toISOString(),
    paidAt: link.paidAt ? link.paidAt.toISOString() : null,
    paidAmountCents: link.paidAmountCents,
    paidByName: link.paidByName,
    path: `/pagar/${link.slug}`,
  }
}
