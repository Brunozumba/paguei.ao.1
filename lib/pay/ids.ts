import { randomBytes, randomInt } from 'crypto'

const SLUG_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz'

export function newId(prefix: string, bytes = 10): string {
  return `${prefix}_${randomBytes(bytes).toString('hex')}`
}

export function generatePaymentId(): string {
  return newId('pay', 12)
}

export function generateLinkId(): string {
  return newId('plink', 10)
}

export function generateLinkSlug(length = 10): string {
  let slug = ''
  for (let index = 0; index < length; index += 1) {
    slug += SLUG_ALPHABET[randomInt(0, SLUG_ALPHABET.length)]
  }
  return slug
}

export function generateEventId(): string {
  return newId('evt', 10)
}

export function generateWebhookEndpointId(): string {
  return newId('whe', 8)
}

export function generateDeliveryId(): string {
  return newId('whd', 8)
}

export function generateApiKeyId(): string {
  return newId('key', 8)
}

export function generateMerchantId(): string {
  return newId('mch', 8)
}

export function generateRequestId(): string {
  return newId('req', 8)
}

export function buildHandle(name: string, email: string): string {
  const source = (name || email.split('@')[0] || 'negocio')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
  const base = source.slice(0, 20) || 'negocio'
  return base.length >= 3 ? base : `${base}${randomInt(100, 999)}`
}
