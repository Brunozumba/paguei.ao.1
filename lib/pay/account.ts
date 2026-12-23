import { cache } from 'react'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import {
  listKeysForUser,
  provisionMerchant,
  type ApiKeyRow,
  type MerchantRow,
} from './provision'

export type AccountUser = {
  id: string
  name: string
  email: string
  createdAt: Date
}

export type Account = {
  user: AccountUser
  merchant: MerchantRow
  keys: ApiKeyRow[]
}

export const getOptionalSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() })
})

export const requireAccount = cache(async (): Promise<Account> => {
  const session = await getOptionalSession()
  if (!session?.user) redirect('/entrar')

  const user: AccountUser = {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    createdAt: session.user.createdAt ? new Date(session.user.createdAt) : new Date(),
  }

  const { merchant, keys } = await provisionMerchant(user)
  return { user, merchant, keys }
})

export { listKeysForUser }
export type { ApiKeyRow, MerchantRow }
