import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { AuthShell } from '@/components/auth/auth-shell'
import { getOptionalSession } from '@/lib/paguei/account'

export const metadata: Metadata = {
  title: 'Entrar',
  description: 'Entra na tua conta Paguei para criares links de pagamento e ver os teus recebimentos.',
}

function resolveNext(raw: string | string[] | undefined): string {
  const value = typeof raw === 'string' ? raw : ''
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/app'
  }
  if (value.startsWith('/entrar') || value.startsWith('/criar-conta')) return '/app'
  return value
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>
}) {
  const params = await searchParams
  const next = resolveNext(params.next)
  const session = await getOptionalSession().catch(() => null)
  if (session?.user) redirect(next)

  return (
    <AuthShell>
      <AuthForm mode="sign-in" next={next} />
    </AuthShell>
  )
}
