import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { NewPaymentForm } from '@/components/pay/new-payment-form'

export const metadata: Metadata = {
  title: 'Novo pagamento',
}

export default function NewPaymentPage() {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <Link
        href="/app/pagamentos"
        className="inline-flex w-fit items-center gap-1.5 rounded-lg px-1 py-0.5 text-sm font-medium text-muted-foreground transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" />
        Pagamentos
      </Link>
      <PageHeader
        title="Novo pagamento"
        description="Cria um pagamento manualmente para testar a integração ou cobrar um cliente. Para produção, usa a API ou uma cobrança."
      />
      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <NewPaymentForm />
      </section>
    </div>
  )
}
