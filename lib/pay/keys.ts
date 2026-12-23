import { randomBytes } from 'crypto'
import { createHmac, timingSafeEqual } from 'crypto'

export function generateSecretKey(): string {
  return `sk_live_${randomBytes(24).toString('base64url')}`
}

export function generatePublishableKey(): string {
  return `pk_live_${randomBytes(16).toString('base64url')}`
}

export function generateWebhookSecret(): string {
  return `whsec_${randomBytes(24).toString('base64url')}`
}

export function keyLastFour(secret: string): string {
  return secret.slice(-4)
}

export function maskSecret(secret: string): string {
  if (secret.length <= 12) return '••••••••'
  return `${secret.slice(0, 8)}••••••••••••${secret.slice(-4)}`
}

export function signWebhookPayload(secret: string, timestamp: number, body: string): string {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`, 'utf8').digest('hex')
}

export function verifyWebhookSignature(
  secret: string,
  header: string,
  body: string,
  toleranceSeconds = 300,
): boolean {
  const parts = header.split(',').reduce<Record<string, string>>((acc, part) => {
    const [key, value] = part.split('=')
    if (key && value) acc[key.trim()] = value.trim()
    return acc
  }, {})

  const timestamp = Number(parts.t)
  if (!Number.isFinite(timestamp)) return false
  if (Math.abs(Date.now() / 1000 - timestamp) > toleranceSeconds) return false

  const expected = signWebhookPayload(secret, timestamp, body)
  const received = parts.v1 ?? ''
  const expectedBuffer = Buffer.from(expected, 'utf8')
  const receivedBuffer = Buffer.from(received, 'utf8')
  if (expectedBuffer.length !== receivedBuffer.length) return false
  return timingSafeEqual(expectedBuffer, receivedBuffer)
}
