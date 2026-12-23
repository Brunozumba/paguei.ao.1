'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { apiKeys, merchants, payLinks, webhookEndpoints } from '@/lib/db/schema'
import { normalizeMomenuPhone } from '@/lib/momenu/phone'
import { requireAccount } from '@/lib/pay/account'
import { isMomenuConfigured } from '@/lib/momenu/client'
import {
  LINK_DESCRIPTION_MAX_LENGTH,
  LINK_TITLE_MAX_LENGTH,
  WEBHOOK_EVENTS,
} from '@/lib/pay/constants'
import { parseKzToCents } from '@/lib/pay/format'
import { generateApiKeyId, generateWebhookEndpointId } from '@/lib/pay/ids'
import {
  generatePublishableKey,
  generateSecretKey,
  generateWebhookSecret,
  keyLastFour,
} from '@/lib/pay/keys'
import { createLinkForUser, serializeLink, type LinkRow } from '@/lib/pay/links'
import {
  createPayment,
  refreshPaymentStatusForUser,
} from '@/lib/pay/payments'
import type { ActionResult, LinkApiObject } from '@/lib/pay/types'
import { getBaseUrl } from '@/lib/pay/url'
import { isBlockedWebhookHost } from '@/lib/pay/url-guard'
import { validateAmountCents } from '@/lib/pay/validate'
import { sendTestWebhook } from '@/lib/pay/webhooks'

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error }
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Dados inválidos.'
}

const idSchema = z.string().trim().min(4).max(80)

// ---------------------------------------------------------------- cobranças

const createLinkSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Dá um título à cobrança.')
    .max(LINK_TITLE_MAX_LENGTH, `O título deve ter no máximo ${LINK_TITLE_MAX_LENGTH} caracteres.`),
  description: z
    .string()
    .trim()
    .max(
      LINK_DESCRIPTION_MAX_LENGTH,
      `A descrição deve ter no máximo ${LINK_DESCRIPTION_MAX_LENGTH} caracteres.`,
    )
    .optional()
    .default(''),
  amount: z.string().trim().max(24).optional().default(''),
})

export async function createPaymentLinkAction(input: {
  title: string
  description?: string
  amount?: string
}): Promise<ActionResult<{ link: LinkApiObject }>> {
  const parsed = createLinkSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  let amountCents: number | null = null
  const rawAmount = parsed.data.amount.trim()
  if (rawAmount) {
    const cents = parseKzToCents(rawAmount)
    const check = validateAmountCents(cents)
    if (!check.ok) return fail(check.message)
    amountCents = check.data
  }

  const account = await requireAccount()
  try {
    const row = await createLinkForUser(account.user.id, {
      title: parsed.data.title,
      description: parsed.data.description || null,
      amountCents,
    })
    const baseUrl = await getBaseUrl()
    revalidatePath('/app', 'layout')
    return { ok: true, data: { link: serializeLink(row, baseUrl) } }
  } catch (error) {
    console.error('[paguei] create link failed', error)
    return fail('Não foi possível criar a cobrança agora. Tenta novamente.')
  }
}

export async function setLinkStatusAction(input: {
  id: string
  status: 'active' | 'archived'
}): Promise<ActionResult<{ id: string; status: string }>> {
  const parsed = z
    .object({
      id: idSchema,
      status: z.enum(['active', 'archived']),
    })
    .safeParse(input)
  if (!parsed.success) return fail('Cobrança inválida.')

  const account = await requireAccount()
  try {
    const [updated] = await db
      .update(payLinks)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(and(eq(payLinks.id, parsed.data.id), eq(payLinks.userId, account.user.id)))
      .returning({ id: payLinks.id, status: payLinks.status })
    if (!updated) return fail('Cobrança não encontrada.')
    revalidatePath('/app', 'layout')
    return { ok: true, data: updated }
  } catch (error) {
    console.error('[paguei] link status failed', error)
    return fail('Não foi possível atualizar a cobrança agora.')
  }
}

// ---------------------------------------------------------------- chaves de API

const createKeySchema = z.object({
  name: z.string().trim().min(2, 'Dá um nome à chave.').max(60, 'Nome demasiado longo.'),
})

export async function createApiKeyAction(input: {
  name: string
}): Promise<ActionResult<{ id: string }>> {
  const parsed = createKeySchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const account = await requireAccount()
  try {
    const rows = await db
      .select({ id: apiKeys.id })
      .from(apiKeys)
      .where(eq(apiKeys.userId, account.user.id))
    if (rows.length >= 10) return fail('Atingiste o limite de 10 chaves de API.')

    const secretKey = generateSecretKey()
    const [created] = await db
      .insert(apiKeys)
      .values({
        id: generateApiKeyId(),
        userId: account.user.id,
        name: parsed.data.name,
        secretKey,
        publishableKey: generatePublishableKey(),
        lastFour: keyLastFour(secretKey),
      })
      .returning({ id: apiKeys.id })

    revalidatePath('/app/desenvolvedores')
    return { ok: true, data: { id: created.id } }
  } catch (error) {
    console.error('[paguei] create key failed', error)
    return fail('Não foi possível criar a chave agora. Tenta novamente.')
  }
}

export async function revokeApiKeyAction(input: {
  id: string
}): Promise<ActionResult<{ id: string }>> {
  const parsed = z.object({ id: idSchema }).safeParse(input)
  if (!parsed.success) return fail('Chave inválida.')

  const account = await requireAccount()
  try {
    const active = await db
      .select({ id: apiKeys.id })
      .from(apiKeys)
      .where(and(eq(apiKeys.userId, account.user.id), eq(apiKeys.status, 'active')))
    if (active.length <= 1) {
      return fail('Precisas de manter pelo menos uma chave ativa.')
    }
    if (!active.some((row) => row.id === parsed.data.id)) {
      return fail('Chave não encontrada ou já desativada.')
    }

    await db
      .update(apiKeys)
      .set({ status: 'revoked' })
      .where(and(eq(apiKeys.id, parsed.data.id), eq(apiKeys.userId, account.user.id)))

    revalidatePath('/app/desenvolvedores')
    return { ok: true, data: { id: parsed.data.id } }
  } catch (error) {
    console.error('[paguei] revoke key failed', error)
    return fail('Não foi possível desativar a chave agora.')
  }
}

// ---------------------------------------------------------------- webhooks

const urlSchema = z
  .string()
  .trim()
  .min(12, 'Indica o URL do teu endpoint.')
  .max(500, 'URL demasiado longo.')

function validateWebhookUrl(raw: string): string | null {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return 'O URL do webhook é inválido.'
  }
  const dev = process.env.NODE_ENV !== 'production'
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
  if (url.protocol !== 'https:' && !(dev && isLocal && url.protocol === 'http:')) {
    return 'O endpoint tem de usar https:// e um endereço público.'
  }
  if (url.username || url.password) return 'O URL não pode incluir credenciais.'
  if (isBlockedWebhookHost(url.hostname)) {
    return 'O endpoint tem de ser um endereço público (redes privadas não são permitidas).'
  }
  return null
}

const createEndpointSchema = z.object({
  url: urlSchema,
  description: z.string().trim().max(120).optional().default(''),
  events: z.array(z.enum(WEBHOOK_EVENTS)).min(1, 'Escolhe pelo menos um evento.'),
})

export async function createWebhookEndpointAction(input: {
  url: string
  description?: string
  events: string[]
}): Promise<ActionResult<{ id: string }>> {
  const parsed = createEndpointSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const urlError = validateWebhookUrl(parsed.data.url)
  if (urlError) return fail(urlError)

  const account = await requireAccount()
  try {
    const existing = await db
      .select({ id: webhookEndpoints.id })
      .from(webhookEndpoints)
      .where(eq(webhookEndpoints.userId, account.user.id))
    if (existing.length >= 10) return fail('Atingiste o limite de 10 endpoints.')

    const [created] = await db
      .insert(webhookEndpoints)
      .values({
        id: generateWebhookEndpointId(),
        userId: account.user.id,
        url: parsed.data.url,
        description: parsed.data.description || null,
        secret: generateWebhookSecret(),
        events: JSON.stringify(parsed.data.events),
      })
      .returning({ id: webhookEndpoints.id })

    revalidatePath('/app/desenvolvedores/webhooks')
    return { ok: true, data: { id: created.id } }
  } catch (error) {
    console.error('[paguei] create webhook failed', error)
    return fail('Não foi possível guardar o endpoint agora. Tenta novamente.')
  }
}

export async function toggleWebhookEndpointAction(input: {
  id: string
  status: 'active' | 'disabled'
}): Promise<ActionResult<{ id: string; status: string }>> {
  const parsed = z
    .object({ id: idSchema, status: z.enum(['active', 'disabled']) })
    .safeParse(input)
  if (!parsed.success) return fail('Endpoint inválido.')

  const account = await requireAccount()
  try {
    const [updated] = await db
      .update(webhookEndpoints)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(
        and(
          eq(webhookEndpoints.id, parsed.data.id),
          eq(webhookEndpoints.userId, account.user.id),
        ),
      )
      .returning({ id: webhookEndpoints.id, status: webhookEndpoints.status })
    if (!updated) return fail('Endpoint não encontrado.')
    revalidatePath('/app/desenvolvedores/webhooks')
    return { ok: true, data: updated }
  } catch (error) {
    console.error('[paguei] toggle webhook failed', error)
    return fail('Não foi possível atualizar o endpoint agora.')
  }
}

export async function deleteWebhookEndpointAction(input: {
  id: string
}): Promise<ActionResult<{ id: string }>> {
  const parsed = z.object({ id: idSchema }).safeParse(input)
  if (!parsed.success) return fail('Endpoint inválido.')

  const account = await requireAccount()
  try {
    const [deleted] = await db
      .delete(webhookEndpoints)
      .where(
        and(
          eq(webhookEndpoints.id, parsed.data.id),
          eq(webhookEndpoints.userId, account.user.id),
        ),
      )
      .returning({ id: webhookEndpoints.id })
    if (!deleted) return fail('Endpoint não encontrado.')
    revalidatePath('/app/desenvolvedores/webhooks')
    return { ok: true, data: deleted }
  } catch (error) {
    console.error('[paguei] delete webhook failed', error)
    return fail('Não foi possível remover o endpoint agora.')
  }
}

export async function testWebhookEndpointAction(input: {
  id: string
}): Promise<
  ActionResult<{ success: boolean; statusCode: number | null; error: string | null; attempts: number }>
> {
  const parsed = z.object({ id: idSchema }).safeParse(input)
  if (!parsed.success) return fail('Endpoint inválido.')

  const account = await requireAccount()
  try {
    const result = await sendTestWebhook(account.user.id, parsed.data.id)
    if (!result.ok) return fail(result.error)
    revalidatePath('/app/desenvolvedores/webhooks')
    return {
      ok: true,
      data: {
        success: result.delivery.success,
        statusCode: result.delivery.statusCode,
        error: result.delivery.error,
        attempts: result.delivery.attempts,
      },
    }
  } catch (error) {
    console.error('[paguei] test webhook failed', error)
    return fail('Não foi possível enviar o evento de teste agora.')
  }
}

// ---------------------------------------------------------------- conta

const updateMerchantSchema = z.object({
  name: z.string().trim().min(2, 'Indica o nome do negócio.').max(80, 'Nome demasiado longo.'),
  phone: z.string().trim().max(24).optional().default(''),
  website: z.string().trim().max(160).optional().default(''),
})

export async function updateMerchantAction(input: {
  name: string
  phone?: string
  website?: string
}): Promise<ActionResult<{ name: string }>> {
  const parsed = updateMerchantSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const website = parsed.data.website.trim()
  if (website && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(website)) {
    return fail('O website deve começar por https:// ou http://.')
  }

  const account = await requireAccount()
  try {
    await db
      .update(merchants)
      .set({
        name: parsed.data.name,
        phone: parsed.data.phone.trim() || null,
        website: website || null,
        updatedAt: new Date(),
      })
      .where(eq(merchants.id, account.merchant.id))
    revalidatePath('/app', 'layout')
    return { ok: true, data: { name: parsed.data.name } }
  } catch (error) {
    console.error('[paguei] update merchant failed', error)
    return fail('Não foi possível guardar as alterações agora.')
  }
}

// ---------------------------------------------------------------- pagamentos (painel)

const dashboardPaymentSchema = z.object({
  amount: z.string().trim().min(1, 'Escreve o valor em Kwanzas.').max(24),
  method: z.enum(['mcx', 'reference'], { error: 'Escolhe um método de pagamento.' }),
  phone: z.string().trim().min(9, 'Indica um número de telemóvel angolano.').max(24),
  description: z.string().trim().max(160).optional().default(''),
  customerName: z.string().trim().max(120).optional().default(''),
  customerNif: z.string().trim().max(20).optional().default(''),
  idempotencyKey: z
    .string()
    .trim()
    .min(8)
    .max(64)
    .regex(/^[A-Za-z0-9-]+$/),
})

export async function createDashboardPaymentAction(input: {
  amount: string
  method: 'mcx' | 'reference'
  phone: string
  description?: string
  customerName?: string
  customerNif?: string
  idempotencyKey: string
}): Promise<ActionResult<{ paymentId: string; status: string }>> {
  const parsed = dashboardPaymentSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  if (!isMomenuConfigured()) {
    return fail('O motor Multicaixa ainda não está configurado. Adiciona a chave MoMenu para começar.')
  }

  const amountCents = parseKzToCents(parsed.data.amount)
  const amountCheck = validateAmountCents(amountCents)
  if (!amountCheck.ok) return fail(amountCheck.message)

  const phone = normalizeMomenuPhone(parsed.data.phone)
  if (!phone) return fail('Usa um número angolano válido, por exemplo 923 456 789.')

  const account = await requireAccount()
  const name = parsed.data.customerName.trim() || null
  let nif = parsed.data.customerNif.trim().toUpperCase() || null
  if (nif && !/^[A-Z0-9]{7,14}$/.test(nif)) {
    return fail('O NIF deve ter 9 a 14 caracteres alfanuméricos.')
  }
  if (!name) nif = null

  try {
    const result = await createPayment({
      userId: account.user.id,
      method: parsed.data.method,
      amountCents: amountCheck.data,
      phone,
      description: parsed.data.description?.trim() || 'Pagamento',
      customer: name || nif ? { name, nif } : null,
      source: 'dashboard',
      idempotencyKey: `dash:${parsed.data.idempotencyKey}`,
    })
    if (!result.ok) return fail(result.error)
    revalidatePath('/app', 'layout')
    return {
      ok: true,
      data: { paymentId: result.payment.id, status: result.payment.status },
    }
  } catch (error) {
    console.error('[paguei] dashboard payment failed', error)
    return fail('Não foi possível criar o pagamento agora. Tenta novamente.')
  }
}

export async function refreshPaymentAction(input: {
  paymentId: string
}): Promise<ActionResult<{ status: string }>> {
  const parsed = z.object({ paymentId: idSchema }).safeParse(input)
  if (!parsed.success) return fail('Pagamento inválido.')

  const account = await requireAccount()
  try {
    const result = await refreshPaymentStatusForUser(account.user.id, parsed.data.paymentId)
    if (!result) return fail('Pagamento não encontrado.')
    revalidatePath('/app', 'layout')
    return { ok: true, data: { status: result.payment.status } }
  } catch (error) {
    console.error('[paguei] refresh payment failed', error)
    return fail('Não foi possível verificar o pagamento agora.')
  }
}
