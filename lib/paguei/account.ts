import { randomInt } from 'crypto'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { profiles, wallets } from '@/lib/db/schema'
import { isValidTag, tagBaseFromIdentity } from '@/lib/paguei/tags'

export type AccountUser = {
  id: string
  name: string
  email: string
  createdAt: Date
}

export type Profile = typeof profiles.$inferSelect
export type Wallet = typeof wallets.$inferSelect

export type Account = {
  user: AccountUser
  profile: Profile
  wallet: Wallet
}

export async function getOptionalSession() {
  return auth.api.getSession({ headers: await headers() })
}

async function getProfileByUserId(userId: string): Promise<Profile | null> {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1)
  return profile ?? null
}

function buildTagCandidates(name: string, email: string): string[] {
  const base = tagBaseFromIdentity(name, email)
  const candidates = new Set<string>()
  if (isValidTag(base)) candidates.add(base)

  for (const digits of [2, 3, 4]) {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const min = digits === 2 ? 10 : digits === 3 ? 100 : 1000
      const max = digits === 2 ? 100 : digits === 3 ? 1000 : 10000
      const room = 20 - digits - 1
      const stem = base.slice(0, room).replace(/_+$/g, '')
      const candidate = `${stem}_${randomInt(min, max)}`
      if (isValidTag(candidate)) candidates.add(candidate)
    }
  }

  candidates.add(`paguei_${randomInt(1000, 10000)}`)
  return Array.from(candidates)
}

async function getOrCreateProfile(user: AccountUser): Promise<Profile> {
  const existing = await getProfileByUserId(user.id)
  if (existing) return existing

  for (const candidate of buildTagCandidates(user.name, user.email)) {
    const [created] = await db
      .insert(profiles)
      .values({ userId: user.id, tag: candidate })
      .onConflictDoNothing()
      .returning()

    if (created) return created

    const profileForUser = await getProfileByUserId(user.id)
    if (profileForUser) return profileForUser
  }

  throw new Error('Não foi possível reservar um @paguei para esta conta.')
}

async function ensureWallet(userId: string) {
  await db.insert(wallets).values({ userId }).onConflictDoNothing()
}

export async function ensureAccount(input: {
  id: string
  name: string
  email: string
  createdAt?: Date | string | null
}): Promise<Account> {
  const user: AccountUser = {
    id: input.id,
    name: input.name,
    email: input.email,
    createdAt: input.createdAt ? new Date(input.createdAt) : new Date(),
  }

  const profile = await getOrCreateProfile(user)
  await ensureWallet(user.id)

  const [wallet] = await db
    .select()
    .from(wallets)
    .where(eq(wallets.userId, user.id))
    .limit(1)

  if (!wallet) throw new Error('Carteira indisponível.')

  return { user, profile, wallet }
}

export async function requireAccount(): Promise<Account> {
  const session = await getOptionalSession()
  if (!session?.user) redirect('/entrar')

  return ensureAccount({
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    createdAt: session.user.createdAt,
  })
}
