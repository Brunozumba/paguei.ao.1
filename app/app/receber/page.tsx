import type { Metadata } from 'next'
import { LinkCreator } from '@/components/app/link-creator'
import { LinksList } from '@/components/app/links-list'
import { PageHeader } from '@/components/app/page-header'
import { requireAccount } from '@/lib/paguei/account'
import { getLinksForUser } from '@/lib/paguei/queries'
import { serializeLink } from '@/lib/paguei/serialize'

export const metadata: Metadata = {
  title: 'Receber',
}

export default async function ReceivePage() {
  const account = await requireAccount()
  const links = await getLinksForUser(account.user.id)
  const summaries = links.map(serializeLink)

  return (
    <div className="flex flex-col gap-6 lg:gap-7">
      <PageHeader
        eyebrow="Cobrar"
        title="Recebe com um link."
        description="Cria um link de pagamento, partilha no WhatsApp e recebe assim que o pagamento cair na tua carteira."
      />

      <div className="grid items-start gap-4 lg:grid-cols-[0.86fr_1.14fr] lg:gap-5">
        <LinkCreator />
        <LinksList links={summaries} />
      </div>
    </div>
  )
}
