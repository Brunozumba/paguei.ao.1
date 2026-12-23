import type { Metadata } from 'next'
import { AppShell } from '@/components/app/app-shell'
import { Toaster } from '@/components/ui/sonner'
import { requireAccount } from '@/lib/pay/account'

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
    <AppShell
      user={{
        name: account.user.name,
        email: account.user.email,
        business: account.merchant.name,
      }}
    >
      {children}
      <Toaster position="top-center" theme="light" />
    </AppShell>
  )
}
