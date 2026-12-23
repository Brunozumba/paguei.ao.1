import type { Metadata } from 'next'
import { PageHeader } from '@/components/app/page-header'
import { CreateLinkForm } from '@/components/pay/create-link-form'
import { LinkCard, type LinkCardData } from '@/components/pay/link-card'
import { requireAccount } from '@/lib/pay/account'
import { listLinksForUser } from '@/lib/pay/links'
import { getBaseUrl } from '@/lib/pay/url'

export const metadata: Metadata = {
  title: 'Cobranças',
}

export default async function LinksPage() {
  const account = await requireAccount()
  const [links, baseUrl] = await Promise.all([
    listLinksForUser(account.user.id),
    getBaseUrl(),
  ])

  const serialized: LinkCardData[] = links.map((link) => ({
    id: link.id,
    slug: link.slug,
    title: link.title,
    description: link.description,
    amountCents: link.amountCents != null ? Number(link.amountCents) : null,
    status: link.status,
    createdAt: link.createdAt.toISOString(),
    paidCount: link.paidCount,
    paidTotalCents: link.paidTotalCents,
    pendingCount: link.pendingCount,
  }))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Checkout"
        title="Cobranças"
        description="Cria links de pagamento com checkout alojado ou embutido por iframe. Cada cobrança aceita Multicaixa Express e referência bancária, e pode ser paga várias vezes."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,360px)_1fr] lg:items-start">
        <section className="panel p-5 lg:sticky lg:top-6">
          <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
            Nova cobrança
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Com valor fixo ou valor livre escolhido pelo cliente no checkout.
          </p>
          <div className="mt-4">
            <CreateLinkForm />
          </div>
        </section>

        <section aria-label="Cobranças criadas" className="flex flex-col gap-3">
          {serialized.length > 0 ? (
            serialized.map((link) => <LinkCard key={link.id} link={link} baseUrl={baseUrl} />)
          ) : (
            <div className="rounded-2xl border border-dashed border-input bg-surface p-8 text-center">
              <p className="font-display text-lg font-extrabold text-ink">Ainda sem cobranças.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Cria a tua primeira cobrança para teres um link de checkout e um snippet de iframe.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
