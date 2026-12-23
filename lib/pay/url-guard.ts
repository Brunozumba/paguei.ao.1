const PRIVATE_HOST_PATTERNS = [
  /^localhost$/i,
  /\.local$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^169\.254\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^0\./,
]

export function isPrivateHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === '::1' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) {
    return true
  }
  return PRIVATE_HOST_PATTERNS.some((pattern) => pattern.test(host))
}

/**
 * Webhook targets must be public. Localhost is only tolerated while developing
 * locally; in production private networks are blocked to prevent SSRF.
 */
export function isBlockedWebhookHost(hostname: string): boolean {
  if (!isPrivateHostname(hostname)) return false
  return process.env.NODE_ENV === 'production'
}
