import { NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { apiKeys, apiRequests } from '@/lib/db/schema'
import { API_RATE_LIMIT_PER_MINUTE } from './constants'
import { generateRequestId } from './ids'

export type ApiKeyRecord = typeof apiKeys.$inferSelect

export type ApiContext = {
  userId: string
  apiKeyId: string
  keyName: string
  publishableKey: string
}

export type ApiErrorBody = {
  error: {
    code: string
    message: string
    requestId: string
  }
}

export function apiJson<T>(body: T, status = 200, headers?: HeadersInit): Response {
  return NextResponse.json(body, { status, headers })
}

export function apiError(
  status: number,
  code: string,
  message: string,
  headers?: HeadersInit,
): Response {
  const body: ApiErrorBody = {
    error: { code, message, requestId: generateRequestId() },
  }
  return NextResponse.json(body, { status, headers })
}

type RateWindow = { windowStart: number; count: number }

const globalRate = globalThis as typeof globalThis & {
  __pagueiRateLimits?: Map<string, RateWindow>
}

function rateLimits(): Map<string, RateWindow> {
  if (!globalRate.__pagueiRateLimits) globalRate.__pagueiRateLimits = new Map()
  return globalRate.__pagueiRateLimits
}

function checkRateLimit(keyId: string): { ok: true } | { ok: false; retryAfterSeconds: number } {
  const now = Date.now()
  const map = rateLimits()
  const current = map.get(keyId)
  if (!current || now - current.windowStart >= 60_000) {
    map.set(keyId, { windowStart: now, count: 1 })
    return { ok: true }
  }
  if (current.count >= API_RATE_LIMIT_PER_MINUTE) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((60_000 - (now - current.windowStart)) / 1000)),
    }
  }
  current.count += 1
  return { ok: true }
}

function extractKey(request: Request): string | null {
  const authorization = request.headers.get('authorization')
  if (authorization) {
    const match = authorization.match(/^Bearer\s+(.+)$/i)
    if (match?.[1]) return match[1].trim()
  }
  const headerKey = request.headers.get('x-api-key')
  if (headerKey && headerKey.trim()) return headerKey.trim()
  return null
}

export async function logApiRequest(entry: {
  userId: string
  apiKeyId: string | null
  source: 'api' | 'mcp'
  method: string
  path: string
  status: number
  durationMs: number
}) {
  try {
    await db.insert(apiRequests).values({
      id: generateRequestId(),
      userId: entry.userId,
      apiKeyId: entry.apiKeyId,
      source: entry.source,
      method: entry.method,
      path: entry.path,
      status: entry.status,
      durationMs: Math.max(0, Math.round(entry.durationMs)),
    })
  } catch (error) {
    console.error('[pay:api] failed to log request', error)
  }
}

export async function authenticateApiKey(
  request: Request,
): Promise<
  | { ok: true; ctx: ApiContext }
  | { ok: false; response: Response; keyId?: string; userId?: string }
> {
  const token = extractKey(request)
  if (!token) {
    return {
      ok: false,
      response: apiError(
        401,
        'MISSING_API_KEY',
        'Envia a tua chave secreta no header Authorization: Bearer sk_live_... ou x-api-key.',
        { 'WWW-Authenticate': 'Bearer' },
      ),
    }
  }

  const [key] = await db
    .select()
    .from(apiKeys)
    .where(eq(apiKeys.secretKey, token))
    .limit(1)

  if (!key || key.status !== 'active') {
    return {
      ok: false,
      response: apiError(
        401,
        'INVALID_API_KEY',
        'A chave de API é inválida ou foi desativada.',
        { 'WWW-Authenticate': 'Bearer' },
      ),
    }
  }

  const limit = checkRateLimit(key.id)
  if (!limit.ok) {
    return {
      ok: false,
      keyId: key.id,
      userId: key.userId,
      response: apiError(
        429,
        'RATE_LIMIT_EXCEEDED',
        'Demasiados pedidos. Aguarda alguns segundos e tenta novamente.',
        { 'Retry-After': String(limit.retryAfterSeconds) },
      ),
    }
  }

  return {
    ok: true,
    ctx: {
      userId: key.userId,
      apiKeyId: key.id,
      keyName: key.name,
      publishableKey: key.publishableKey,
    },
  }
}

/**
 * Wraps a public API route: authenticates the secret key, enforces the rate
 * limit, catches errors and records the request for API consumption reports.
 */
export async function runApiHandler(
  request: Request,
  handler: (ctx: ApiContext) => Promise<Response>,
  options: { source?: 'api' | 'mcp'; path?: string } = {},
): Promise<Response> {
  const url = new URL(request.url)
  const source = options.source ?? 'api'
  const path = options.path ?? url.pathname
  const startedAt = performance.now()

  const auth = await authenticateApiKey(request)
  if (!auth.ok) {
    if (auth.userId) {
      await logApiRequest({
        userId: auth.userId,
        apiKeyId: auth.keyId ?? null,
        source,
        method: request.method,
        path,
        status: auth.response.status,
        durationMs: performance.now() - startedAt,
      })
    }
    return auth.response
  }

  let response: Response
  try {
    response = await handler(auth.ctx)
  } catch (error) {
    console.error('[pay:api] unhandled error', { path, error })
    response = apiError(500, 'INTERNAL_ERROR', 'Erro interno ao processar o pedido.')
  }

  await Promise.all([
    logApiRequest({
      userId: auth.ctx.userId,
      apiKeyId: auth.ctx.apiKeyId,
      source,
      method: request.method,
      path,
      status: response.status,
      durationMs: performance.now() - startedAt,
    }),
    db
      .update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, auth.ctx.apiKeyId))
      .catch(() => undefined),
  ])

  return response
}
