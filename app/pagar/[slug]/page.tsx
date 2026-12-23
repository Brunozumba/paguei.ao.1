import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ShieldCheck } from 'lucide-react'
import { CheckoutClient } from '@/components/pay/checkout-client'
import { getCheckoutLink } from '@/lib/pay/links'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const data = await getCheckoutLink(slug).catch(() => null)
  return {
    title: data ? `Pagar · ${data.link.title}` : 'Checkout',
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
  const data = await getCheckoutLink(slug)

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-5">
        <div className="panel w-full max-w-md p-8 text-center">
          <p className="label-mono text-muted-foreground">Checkout</p>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
            Esta cobrança não existe
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Confirma o link com quem te enviou a cobrança.
          </p>
        </div>
      </main>
    )
  }

  const { link, merchantName } = data
  const active = link.status === 'active'

  const card = (
    <div className="w-full max-w-md overflow-hidden rounded-[1.75rem] border-2 border-ink bg-surface shadow-[0_8px_0_0_var(--ink)]">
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
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.04em] text-ink">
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
      <div aria-hidden="true" className="bg-dotgrid pointer-events-none absolute inset-0 opacity-50" />
      <div className="relative flex w-full flex-col items-center">
        <Link
          href="/"
          className="mb-6 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-muted-foreground transition-colors hover:bg-surface hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Paguei
        </Link>
        {card}
        <p className="relative mt-6 flex items-center gap-1.5 text-center text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Checkout protegido por Paguei · Multicaixa Express e referência bancária
        </p>
      </div>
    </main>
  )
}
