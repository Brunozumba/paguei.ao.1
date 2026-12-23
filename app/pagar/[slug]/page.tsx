import type { Metadata } from 'next'
import Link from 'next/link'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { merchants } from '@/lib/db/schema'
import { CheckoutClient } from '@/components/pay/checkout-client'
import { getLinkBySlug } from '@/lib/pay/links'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const link = await getLinkBySlug(slug).catch(() => null)
  return {
    title: link ? `Pagar · ${link.title}` : 'Checkout',
    robots: { index: false, follow: false },
  }
}

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ embed?: string }>
}) {
  const { slug } = await params
  const { embed } = await searchParams
  const isEmbed = embed === '1'
  const link = await getLinkBySlug(slug)

  if (!link) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-5">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
          <p className="label-mono text-muted-foreground">Checkout</p>
          <h1 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-ink">
            Esta cobrança não existe
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Confirma o link com quem te enviou a cobrança.
          </p>
        </div>
      </main>
    )
  }

  const [merchant] = await db
    .select({ name: merchants.name })
    .from(merchants)
    .where(eq(merchants.userId, link.userId))
    .limit(1)

  const merchantName = merchant?.name ?? 'Paguei'
  const active = link.status === 'active'

  const card = (
    <div className="w-full max-w-md overflow-hidden rounded-2xl border border-border bg-surface shadow-[0_24px_60px_-32px_rgba(14,17,22,0.35)]">
      {active ? (
        <CheckoutClient
          link={{
            slug: link.slug,
            title: link.title,
            description: link.description,
            amountCents: link.amountCents != null ? Number(link.amountCents) : null,
          }}
          merchantName={merchantName}
          embed={isEmbed}
        />
      ) : (
        <div className="p-8 text-center">
          <p className="label-mono text-muted-foreground">{merchantName}</p>
          <h1 className="mt-2 text-xl font-semibold tracking-[-0.03em] text-ink">
            {link.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Esta cobrança foi arquivada e já não aceita pagamentos.
          </p>
        </div>
      )}
    </div>
  )

  if (isEmbed) {
    return <main className="flex min-h-screen items-start justify-center bg-transparent p-2">{card}</main>
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-10">
      <div aria-hidden="true" className="bg-blueprint pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative flex w-full flex-col items-center">
        {card}
        <p className="relative mt-6 text-center text-xs text-muted-foreground">
          Checkout protegido por{' '}
          <Link href="/" className="font-semibold text-ink underline decoration-border underline-offset-4">
            Paguei
          </Link>{' '}
          · Multicaixa Express e referência bancária
        </p>
      </div>
    </main>
  )
}
