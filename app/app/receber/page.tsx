import type { Metadata } from 'next'
import { LinkCreator } from '@/components/app/link-creator'
import { LinksList } from '@/components/app/links-list'
import { PageHeader } from '@/components/app/page-header'
import { requireAccount } from '@/lib/paguei/account'
import { getLinksForUser } from '@/lib/paguei/queries'
import { serializeLink } from '@/lib/paguei/serialize'
import { isPayoutConfigured } from '@/lib/paguei/split'

export const metadata: Metadata = {
  title: 'Receber',
}

export default async function ReceivePage() {
  const account = await requireAccount()
  const links = await getLinksForUser(account.user.id)
  const summaries = links.map(serializeLink)
  const payoutReady = isPayoutConfigured(account.profile)

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow="Cobrar"
        title="Recebe com um link."
        description="Cria um link de pagamento e partilha no WhatsApp. O valor cai direto na tua conta bancária: a MoMenu retém 2% e o Paguei 2%."
      />

      <div className="grid items-start gap-4 lg:grid-cols-[0.86fr_1.14fr] lg:gap-5">
        <LinkCreator payoutReady={payoutReady} />
        <LinksList links={summaries} />
      </div>
    </div>
  )
}
