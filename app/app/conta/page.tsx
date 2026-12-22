import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { AccountForm } from '@/components/app/account-form'
import { LogoutButton } from '@/components/app/logout-button'
import { PageHeader } from '@/components/app/page-header'
import { InitialsAvatar } from '@/components/brand/avatar'
import { requireAccount } from '@/lib/paguei/account'
import { formatMonthYear } from '@/lib/paguei/format'

export const metadata: Metadata = {
  title: 'Conta',
}

export default async function AccountPage() {
  const account = await requireAccount()

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow="Conta"
        title="A tua conta Paguei."
        description="Gere o teu @paguei e os teus dados. É isto que as outras pessoas veem quando te pagam ou recebem de ti."
      />

      <div className="grid items-start gap-4 lg:grid-cols-[0.8fr_1.2fr] lg:gap-5">
        <div className="flex flex-col gap-4">
          <section className="relative overflow-hidden rounded-[1.7rem] bg-ink p-6 text-surface">
            <div aria-hidden="true" className="bg-dotgrid-light absolute inset-0 opacity-30" />
            <div className="relative">
              <InitialsAvatar name={account.user.name} tone="gold" size="2xl" />
              <h2 className="mt-4 font-display text-3xl leading-none font-extrabold tracking-[-0.04em] text-balance">
                {account.user.name}
              </h2>
              <p className="mt-2 font-mono text-sm text-surface/65">@{account.profile.tag}</p>
              <p className="mt-4 text-sm break-all text-surface/65">{account.user.email}</p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-surface/15 pt-4 text-xs text-surface/55">
                <span>Membro desde {formatMonthYear(account.user.createdAt)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-[1.5rem] border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
              Sessão
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              A sessão fica guardada neste dispositivo durante 7 dias. Podes
              terminar sessão quando quiseres.
            </p>
            <LogoutButton className="mt-4 w-full" />
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <AccountForm
            initialTag={account.profile.tag}
            initialPhone={account.profile.phone}
          />

          <section className="rounded-[1.5rem] border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
              Carregar saldo
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Usa Multicaixa Express ou uma referência bancária para pôr saldo
              na tua carteira Paguei. O teu número de telemóvel é usado para
              enviar o pedido de pagamento.
            </p>
            <Link
              href="/app/carregar"
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-ink underline decoration-brand/40 decoration-2 underline-offset-4 transition-colors hover:text-brand hover:decoration-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Carregar saldo
              <ArrowRight className="size-4" />
            </Link>
          </section>

          <section className="rounded-[1.5rem] border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
              Como apareces para os outros
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
              Quando alguém te transfere, vê o teu nome e o teu @paguei. Nos links
              de pagamento, a página pública mostra apenas o teu nome, o teu @ e
              os detalhes da cobrança — o teu email nunca é mostrado.
            </p>
            <p className="mt-3 rounded-xl bg-background/70 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              Os carregamentos e pagamentos externos são processados pela MoMenu
              com Multicaixa Express ou referência bancária. O Paguei não guarda
              dados do teu banco.
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
