import { randomInt } from 'crypto'
import { asc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { apiKeys, merchants } from '@/lib/db/schema'
import { buildHandle, generateApiKeyId, generateMerchantId } from './ids'
import { generatePublishableKey, generateSecretKey, keyLastFour } from './keys'

export type MerchantRow = typeof merchants.$inferSelect
export type ApiKeyRow = typeof apiKeys.$inferSelect

type ProvisionInput = {
  id: string
  name: string
  email: string
}

async function findMerchantByUser(userId: string): Promise<MerchantRow | null> {
  const [merchant] = await db
    .select()
    .from(merchants)
    .where(eq(merchants.userId, userId))
    .limit(1)
  return merchant ?? null
}

async function ensureMerchantRow(user: ProvisionInput): Promise<MerchantRow> {
  const existing = await findMerchantByUser(user.id)
  if (existing) return existing

  const baseHandle = buildHandle(user.name, user.email)
  const candidates = [baseHandle]
  for (let attempt = 0; attempt < 6; attempt += 1) {
    candidates.push(`${baseHandle.slice(0, 18)}${randomInt(100, 9999)}`)
  }

  for (const handle of candidates) {
    const [created] = await db
      .insert(merchants)
      .values({
        id: generateMerchantId(),
        userId: user.id,
        name: user.name?.trim() || user.email.split('@')[0] || 'O meu negócio',
        handle,
      })
      .onConflictDoNothing()
      .returning()
    if (created) return created

    const byUser = await findMerchantByUser(user.id)
    if (byUser) return byUser
  }

  throw new Error('merchant_provision_failed')
}

async function ensureDefaultKey(userId: string): Promise<void> {
  const existing = await db
    .select({ id: apiKeys.id })
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId))
    .limit(1)
  if (existing.length > 0) return

  const secretKey = generateSecretKey()
  const publishableKey = generatePublishableKey()

  await db
    .insert(apiKeys)
    .values({
      id: generateApiKeyId(),
      userId,
      name: 'Chave principal',
      secretKey,
      publishableKey,
      lastFour: keyLastFour(secretKey),
    })
    .onConflictDoNothing()
}

export async function listKeysForUser(userId: string): Promise<ApiKeyRow[]> {
  return db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId))
    .orderBy(asc(apiKeys.createdAt))
}

/**
 * Creates the merchant workspace and its default live API key the first time a
 * user is seen. Safe to call repeatedly and from parallel requests.
 */
export async function provisionMerchant(user: ProvisionInput): Promise<{
  merchant: MerchantRow
  keys: ApiKeyRow[]
}> {
  // Fast path for existing accounts: load merchant and keys in parallel.
  const [existingMerchant, existingKeys] = await Promise.all([
    findMerchantByUser(user.id),
    listKeysForUser(user.id),
  ])

  const merchant = existingMerchant ?? (await ensureMerchantRow(user))

  if (existingKeys.length > 0) {
    return { merchant, keys: existingKeys }
  }

  await ensureDefaultKey(user.id)
  const keys = await listKeysForUser(user.id)
  return { merchant, keys }
}
