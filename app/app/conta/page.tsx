import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, Landmark } from 'lucide-react'
import { PageHeader } from '@/components/app/page-header'
import { CopyButton } from '@/components/pay/copy-button'
import { AccountSettingsForm } from '@/components/pay/account-settings-form'
import { requireAccount } from '@/lib/pay/account'
import { formatDateLong } from '@/lib/pay/format'

export const metadata: Metadata = {
  title: 'Conta',
}

export default async function AccountPage() {
  const account = await requireAccount()
  const { merchant, user } = account

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Conta"
        title="Definições da conta"
        description="Dados do negócio usados no checkout, na fatura e no suporte ao cliente."
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.4fr_1fr] lg:items-start">
        <section className="panel p-5 sm:p-6">
          <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
            Negócio
          </h2>
          <div className="mt-4">
            <AccountSettingsForm
              defaultValue={{
                name: merchant.name,
                phone: merchant.phone ?? '',
                website: merchant.website ?? '',
              }}
            />
          </div>
        </section>

        <div className="flex flex-col gap-4">
          <section className="panel p-5">
            <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
              Identificação
            </h2>
            <dl className="mt-3 divide-y divide-border text-sm">
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-muted-foreground">Email</dt>
                <dd className="truncate font-medium text-ink">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-muted-foreground">ID do comerciante</dt>
                <dd className="flex items-center gap-1">
                  <code className="font-mono text-xs text-ink">{merchant.id}</code>
                  <CopyButton value={merchant.id} ariaLabel="Copiar id do comerciante" />
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-muted-foreground">Handle</dt>
                <dd className="font-mono text-xs text-ink">@{merchant.handle}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="text-muted-foreground">Conta criada em</dt>
                <dd className="font-medium text-ink">{formatDateLong(merchant.createdAt)}</dd>
              </div>
            </dl>
          </section>

          <section className="panel-dark p-5">
            <p className="flex items-center gap-2 font-display text-base font-extrabold text-paper">
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-sun text-ink">
                <Landmark className="size-4" />
              </span>
              Conta bancária de liquidação
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-paper/65">
              O levantamento é instantâneo: cada pagamento confirmado segue para a conta bancária
              verificada no portal da MoMenu, com a taxa de 2% descontada. Confirma ou atualiza os
              teus dados bancários no painel da MoMenu.
            </p>
            <Link
              href="/docs#liquidacao"
              target="_blank"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-paper underline decoration-paper/30 decoration-2 underline-offset-4 hover:decoration-paper"
            >
              Como funciona a liquidação
              <ArrowUpRight className="size-4" />
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}
