import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Landmark } from 'lucide-react'
import { AccountForm } from '@/components/app/account-form'
import { LogoutButton } from '@/components/app/logout-button'
import { PageHeader } from '@/components/app/page-header'
import { InitialsAvatar } from '@/components/brand/avatar'
import { requireAccount } from '@/lib/paguei/account'
import { formatMonthYear } from '@/lib/paguei/format'
import { isPayoutConfigured } from '@/lib/paguei/split'

export const metadata: Metadata = {
  title: 'Conta',
}

export default async function AccountPage() {
  const account = await requireAccount()
  const payoutReady = isPayoutConfigured(account.profile)

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow="Conta"
        title="A tua conta Paguei."
        description="Gere o teu @paguei e os teus dados de recebimento. É para o IBAN que indicas aqui que os teus pagamentos são transferidos."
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

              <div className="mt-6 flex items-center gap-2.5 border-t border-dashed border-surface/15 pt-4 text-xs text-surface/55">
                <Landmark className="size-4 shrink-0" />
                <span>
                  {payoutReady && account.profile.payoutIban
                    ? `Recebimentos para IBAN •••• ${account.profile.payoutIban.slice(-4)}`
                    : 'Conta bancária por configurar'}
                </span>
              </div>

              <div className="mt-3 text-xs text-surface/55">
                Membro desde {formatMonthYear(account.user.createdAt)}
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
            initialPayoutIban={account.profile.payoutIban}
            initialPayoutName={account.profile.payoutName}
            initialPayoutNif={account.profile.payoutNif}
          />

          <section className="rounded-[1.5rem] border border-border bg-surface p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
              Como o dinheiro chega até ti
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
              O Paguei não é uma carteira e não guarda dinheiro. Quando alguém paga
              um dos teus links, a MoMenu divide o valor no momento: 2% ficam com a
              MoMenu, 2% vão para a conta MoMenu do Paguei e o resto é transferido
              para o IBAN que indicaste acima.
            </p>
            <p className="mt-3 rounded-xl bg-background/70 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              No painel fica apenas o registo dos pagamentos que recebeste, com o
              valor pago, as taxas e o valor que caiu na tua conta. Cada pagamento
              tem de ser de pelo menos Kz 2.600,00 para o split ser aceite.
            </p>
            {!payoutReady ? (
              <p className="mt-3 text-sm font-medium text-destructive">
                Preenche os dados de recebimento acima para começares a receber.
              </p>
            ) : (
              <Link
                href="/app/receber"
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-ink underline decoration-brand/40 decoration-2 underline-offset-4 transition-colors hover:text-brand hover:decoration-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                Criar um link de pagamento
                <ArrowRight className="size-4" />
              </Link>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
