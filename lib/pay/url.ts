import { cache } from 'react'
import { headers } from 'next/headers'

export const getBaseUrl = cache(async (): Promise<string> => {
  const store = await headers()
  const host = store.get('x-forwarded-host') ?? store.get('host')
  if (host) {
    const local = host.startsWith('localhost') || host.startsWith('127.0.0.1')
    const proto = store.get('x-forwarded-proto') ?? (local ? 'http' : 'https')
    return `${proto}://${host}`
  }
  const fallback =
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.BETTER_AUTH_URL ??
    process.env.V0_RUNTIME_URL ??
    'http://localhost:3000'
  return fallback.startsWith('http') ? fallback : `https://${fallback}`
})

export function baseUrlFromRequest(request: Request): string {
  const url = new URL(request.url)
  return `${url.protocol}//${url.host}`
}
