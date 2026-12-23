import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth/auth-form'
import { AuthShell } from '@/components/auth/auth-shell'
import { getOptionalSession } from '@/lib/pay/account'

export const metadata: Metadata = {
  title: 'Criar conta',
  description:
    'Cria a tua conta Paguei e recebe automaticamente uma chave de API para cobrar por Multicaixa Express e referência bancária.',
}

function resolveNext(raw: string | string[] | undefined): string {
  const value = typeof raw === 'string' ? raw : ''
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) {
    return '/app'
  }
  if (value.startsWith('/entrar') || value.startsWith('/criar-conta')) return '/app'
  return value
}

export default async function SignUpPage({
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
      <AuthForm mode="sign-up" next={next} />
    </AuthShell>
  )
}
