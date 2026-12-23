import { after } from 'next/server'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { webhookDeliveries, webhookEndpoints } from '@/lib/db/schema'
import { generateDeliveryId, generateEventId } from './ids'
import { signWebhookPayload } from './keys'
import { isBlockedWebhookHost } from './url-guard'

export type WebhookEndpointRow = typeof webhookEndpoints.$inferSelect
export type WebhookDeliveryRow = typeof webhookDeliveries.$inferSelect

export type WebhookEventPayload = {
  id: string
  type: string
  createdAt: string
  data: Record<string, unknown>
}

export function parseWebhookEvents(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((value): value is string => typeof value === 'string')
  } catch {
    return []
  }
}

export function endpointSubscribesTo(endpoint: WebhookEndpointRow, eventType: string): boolean {
  if (endpoint.status !== 'active') return false
  const events = parseWebhookEvents(endpoint.events)
  return events.includes('*') || events.includes(eventType)
}

type DeliveryResult = {
  deliveryId: string
  endpointId: string
  url: string
  success: boolean
  statusCode: number | null
  error: string | null
  attempts: number
}

const MAX_ATTEMPTS = 3
const REQUEST_TIMEOUT_MS = 8_000
const RETRY_DELAYS_MS = [350, 1_000]

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function deliverToEndpoint(
  endpoint: WebhookEndpointRow,
  event: WebhookEventPayload,
): Promise<DeliveryResult> {
  const body = JSON.stringify(event)
  const timestamp = Math.floor(Date.now() / 1000)
  const signature = signWebhookPayload(endpoint.secret, timestamp, body)

  let targetHost = ''
  try {
    targetHost = new URL(endpoint.url).hostname
  } catch {
    targetHost = ''
  }
  if (!targetHost || isBlockedWebhookHost(targetHost)) {
    const deliveryId = await recordDelivery(endpoint, event, body, {
      statusCode: null,
      success: false,
      error: 'blocked_target',
      attempts: 1,
      durationMs: 0,
    })
    return {
      deliveryId,
      endpointId: endpoint.id,
      url: endpoint.url,
      success: false,
      statusCode: null,
      error: 'blocked_target',
      attempts: 1,
    }
  }

  let statusCode: number | null = null
  let error: string | null = null
  let attempts = 0
  const startedAt = Date.now()

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    attempts = attempt
    statusCode = null
    error = null

    try {
      const response = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Paguei-Webhooks/1.0',
          'Paguei-Event-Id': event.id,
          'Paguei-Event-Type': event.type,
          'Paguei-Signature': `t=${timestamp},v1=${signature}`,
        },
        body,
        redirect: 'manual',
        cache: 'no-store',
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })

      statusCode = response.status
      const responseText = await response.text().catch(() => '')
      if (response.status >= 200 && response.status < 300) {
        const deliveryId = await recordDelivery(endpoint, event, body, {
          statusCode,
          success: true,
          error: null,
          attempts,
          durationMs: Date.now() - startedAt,
        })
        return { deliveryId, endpointId: endpoint.id, url: endpoint.url, success: true, statusCode, error: null, attempts }
      }

      error =
        response.status >= 300 && response.status < 400
          ? `redirect_not_followed (${response.status})`
          : `http_${response.status}${responseText ? `: ${responseText.slice(0, 200)}` : ''}`
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : String(caught)
      error = message.includes('abort') ? 'timeout' : message.slice(0, 240)
    }

    if (attempt < MAX_ATTEMPTS) {
      await sleep(RETRY_DELAYS_MS[attempt - 1] ?? 1_000)
    }
  }

  const deliveryId = await recordDelivery(endpoint, event, body, {
    statusCode,
    success: false,
    error: error ?? 'delivery_failed',
    attempts,
    durationMs: Date.now() - startedAt,
  })

  return {
    deliveryId,
    endpointId: endpoint.id,
    url: endpoint.url,
    success: false,
    statusCode,
    error: error ?? 'delivery_failed',
    attempts,
  }
}

async function recordDelivery(
  endpoint: WebhookEndpointRow,
  event: WebhookEventPayload,
  body: string,
  result: {
    statusCode: number | null
    success: boolean
    error: string | null
    attempts: number
    durationMs: number
  },
): Promise<string> {
  const deliveryId = generateDeliveryId()
  try {
    await db.insert(webhookDeliveries).values({
      id: deliveryId,
      endpointId: endpoint.id,
      userId: endpoint.userId,
      eventId: event.id,
      event: event.type,
      url: endpoint.url,
      payload: body.slice(0, 20_000),
      statusCode: result.statusCode,
      success: result.success,
      error: result.error,
      attempts: result.attempts,
      durationMs: result.durationMs,
    })
  } catch (caught) {
    console.error('[pay:webhook] failed to record delivery', caught)
  }
  return deliveryId
}

export async function dispatchEvent(
  userId: string,
  type: string,
  data: Record<string, unknown>,
): Promise<{ event: WebhookEventPayload; deliveries: DeliveryResult[] }> {
  const event: WebhookEventPayload = {
    id: generateEventId(),
    type,
    createdAt: new Date().toISOString(),
    data,
  }

  const endpoints = await db
    .select()
    .from(webhookEndpoints)
    .where(and(eq(webhookEndpoints.userId, userId), eq(webhookEndpoints.status, 'active')))

  const targets = endpoints.filter((endpoint) => endpointSubscribesTo(endpoint, type))
  if (targets.length === 0) return { event, deliveries: [] }

  const results = await Promise.all(targets.map((endpoint) => deliverToEndpoint(endpoint, event)))
  return { event, deliveries: results }
}

/** Schedules delivery after the response is sent, so payment calls stay fast. */
export function dispatchEventInBackground(
  userId: string,
  type: string,
  data: Record<string, unknown>,
): void {
  after(async () => {
    try {
      await dispatchEvent(userId, type, data)
    } catch (error) {
      console.error('[pay:webhook] dispatch failed', { userId, type, error })
    }
  })
}

/** Dispatches several events in order inside a single deferred task. */
export function dispatchEventsInBackground(
  userId: string,
  events: Array<{ type: string; data: Record<string, unknown> }>,
): void {
  if (events.length === 0) return
  after(async () => {
    for (const item of events) {
      try {
        await dispatchEvent(userId, item.type, item.data)
      } catch (error) {
        console.error('[pay:webhook] dispatch failed', { userId, type: item.type, error })
      }
    }
  })
}

export async function sendTestWebhook(
  userId: string,
  endpointId: string,
): Promise<{ ok: true; delivery: DeliveryResult } | { ok: false; error: string }> {
  const [endpoint] = await db
    .select()
    .from(webhookEndpoints)
    .where(and(eq(webhookEndpoints.id, endpointId), eq(webhookEndpoints.userId, userId)))
    .limit(1)

  if (!endpoint) return { ok: false, error: 'Endpoint não encontrado.' }
  if (endpoint.status !== 'active') return { ok: false, error: 'Endpoint desativado.' }

  const event: WebhookEventPayload = {
    id: generateEventId(),
    type: 'webhook.test',
    createdAt: new Date().toISOString(),
    data: {
      message: 'Evento de teste do Paguei. A tua assinatura foi verificada com sucesso se estás a ver isto.',
      test: true,
    },
  }

  const delivery = await deliverToEndpoint(endpoint, event)
  return { ok: true, delivery }
}
