import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { TransferForm } from '@/components/app/transfer-form'
import { requireAccount } from '@/lib/paguei/account'
import { formatKz } from '@/lib/paguei/format'

export const metadata: Metadata = {
  title: 'Transferir',
}

const tips = [
  'O valor sai do teu saldo na hora e fica no extrato com uma referência única.',
  'Basta o @paguei ou o email de outra conta Paguei para o dinheiro chegar.',
  'Se algo falhar antes de confirmar, o saldo não é debitado.',
]

export default async function TransferPage() {
  const account = await requireAccount()
  const balanceCents = Number(account.wallet.balanceCents)

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow="Enviar dinheiro"
        title="Transferir é só @paguei."
        description="Escreve o @ ou o email de quem recebe, confirma o valor e o dinheiro segue viagem."
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1.38fr_0.62fr] lg:gap-5">
        <TransferForm balanceCents={balanceCents} />

        <aside className="flex flex-col gap-4">
          <section className="relative overflow-hidden rounded-[1.6rem] bg-ink p-5 text-surface sm:p-6">
            <div aria-hidden="true" className="bg-dotgrid-light absolute inset-0 opacity-25" />
            <div className="relative">
              <p className="text-xs font-semibold tracking-[0.16em] text-surface/55 uppercase">
                Saldo disponível
              </p>
              <p className="mt-2 font-display text-3xl leading-none font-extrabold tracking-[-0.045em] break-words">
                {formatKz(balanceCents)}
              </p>
              <p className="mt-4 text-sm leading-relaxed text-surface/65">
                As transferências para contas Paguei chegam no mesmo instante. O
                destinatário vê o movimento no extrato com o teu nome e o teu
                @paguei.
              </p>
              <div className="mt-5 flex items-center gap-2.5 border-t border-dashed border-surface/15 pt-4 text-xs text-surface/55">
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-gold"
                />
                Transferências entre contas Paguei
              </div>
            </div>
          </section>

          <section className="rounded-[1.6rem] border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
              Antes de enviares
            </h2>
            <ul className="mt-4 flex flex-col gap-3">
              {tips.map((tip) => (
                <li key={tip} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-gold text-gold-foreground">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
            <Link
              href="/app"
              className="mt-5 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-ink underline decoration-brand/40 decoration-2 underline-offset-4 transition-colors hover:text-brand hover:decoration-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Voltar à visão geral
              <ArrowRight className="size-4" />
            </Link>
          </section>
        </aside>
      </div>
    </div>
  )
}
