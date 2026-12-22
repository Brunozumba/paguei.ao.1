import { randomBytes, randomInt } from 'crypto'

const SLUG_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz'

export function generateReference(prefix = 'PG'): string {
  return `${prefix}-${randomBytes(4).toString('hex').toUpperCase()}`
}

export function generateSlug(length = 8): string {
  let slug = ''
  for (let index = 0; index < length; index += 1) {
    slug += SLUG_ALPHABET[randomInt(0, SLUG_ALPHABET.length)]
  }
  return slug
}

export function newIdempotencyKey(): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return globalThis.crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}
