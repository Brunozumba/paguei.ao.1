import type { Metadata } from 'next'
import { AppShell } from '@/components/app/app-shell'
import { requireAccount } from '@/lib/paguei/account'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const account = await requireAccount()

  return (
    <AppShell user={{ name: account.user.name, tag: account.profile.tag }}>
      {children}
    </AppShell>
  )
}
