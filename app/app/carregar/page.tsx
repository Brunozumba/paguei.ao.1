import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Check, CircleAlert } from 'lucide-react'
import { MomenuPaymentForm } from '@/components/app/momenu-payment-form'
import { PageHeader } from '@/components/app/page-header'
import { requireAccount } from '@/lib/paguei/account'
import { formatKz } from '@/lib/paguei/format'
import { isMomenuConfigured } from '@/lib/momenu/client'

export const metadata: Metadata = {
  title: 'Carregar saldo',
}

const steps = [
  'Escolhes o valor e o teu número de telemóvel.',
  'Pagas com Multicaixa Express ou com uma referência bancária.',
  'O saldo entra na tua carteira assim que o pagamento for confirmado.',
]

export default async function TopUpPage() {
  const account = await requireAccount()
  const balanceCents = Number(account.wallet.balanceCents)
  const configured = isMomenuConfigured()

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow="Carregar"
        title="Põe saldo na tua carteira."
        description="Carrega com Multicaixa Express ou com uma referência bancária. O saldo entra assim que o pagamento for confirmado."
      />

      <div className="grid items-start gap-4 lg:grid-cols-[1.1fr_0.9fr] lg:gap-5">
        <div className="flex flex-col gap-4">
          {!configured ? (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-gold/60 bg-gold/20 p-4 text-sm leading-relaxed text-ink"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              <span>
                O motor de pagamento ainda não está configurado neste projeto.
                Adiciona <code className="font-mono text-xs">MOMENU_API_KEY</code>{' '}
                às variáveis de ambiente para ativares os carregamentos.
              </span>
            </div>
          ) : null}

          <MomenuPaymentForm kind="topup" defaultPhone={account.profile.phone} />
        </div>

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
                O saldo da tua carteira Paguei serve para transferires para
                outros @paguei e pagares links de pagamento na hora.
              </p>
            </div>
          </section>

          <section className="rounded-[1.6rem] border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
              Como funciona
            </h2>
            <ul className="mt-4 flex flex-col gap-3">
              {steps.map((step) => (
                <li key={step} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-gold text-gold-foreground">
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
            <p className="mt-5 border-t border-dashed border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              Os pagamentos são processados pela MoMenu. O valor mínimo de
              carregamento é Kz 100,00.
            </p>
            <Link
              href="/app"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-ink underline decoration-brand/40 decoration-2 underline-offset-4 transition-colors hover:text-brand hover:decoration-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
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
