'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { payLinks, payPayments } from '@/lib/db/schema'
import { isMomenuConfigured } from '@/lib/momenu/client'
import { normalizeMomenuPhone } from '@/lib/momenu/phone'
import { toCheckoutSummary } from '@/lib/pay/checkout'
import { parseKzToCents } from '@/lib/pay/format'
import { getLinkBySlug } from '@/lib/pay/links'
import { createPayment, syncPendingPayment, type PaymentRow } from '@/lib/pay/payments'
import type { ActionResult, CheckoutSummary } from '@/lib/pay/types'
import { validateAmountCents } from '@/lib/pay/validate'

const NOT_CONFIGURED = 'O motor de pagamento ainda não está configurado.'

const idempotencySchema = z
  .string()
  .trim()
  .min(8, 'Pedido inválido. Tenta novamente.')
  .max(64, 'Pedido inválido. Tenta novamente.')
  .regex(/^[A-Za-z0-9-]+$/, 'Pedido inválido. Tenta novamente.')

const startSchema = z.object({
  slug: z.string().trim().regex(/^[a-z0-9]{6,32}$/, 'Cobrança inválida.'),
  amount: z.string().trim().max(24).optional().default(''),
  method: z.enum(['mcx', 'reference'], { error: 'Escolhe um método de pagamento.' }),
  phone: z.string().trim().min(9, 'Indica um número de telemóvel angolano.').max(24),
  customerName: z.string().trim().max(120).optional().default(''),
  customerNif: z.string().trim().max(20).optional().default(''),
  idempotencyKey: idempotencySchema,
})

const statusSchema = z.object({
  paymentId: z.string().trim().regex(/^pay_[a-f0-9]{16,40}$/, 'Pagamento inválido.'),
})

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error }
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Dados inválidos.'
}

export async function startLinkPaymentAction(input: {
  slug: string
  amount?: string
  method: 'mcx' | 'reference'
  phone: string
  customerName?: string
  customerNif?: string
  idempotencyKey: string
}): Promise<ActionResult<CheckoutSummary>> {
  const parsed = startSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  if (!isMomenuConfigured()) return fail(NOT_CONFIGURED)

  const { slug, method } = parsed.data
  try {
    const link = await getLinkBySlug(slug)
    if (!link) return fail('Esta cobrança não existe.')
    if (link.status !== 'active') return fail('Esta cobrança já não está disponível.')

    const amountCents =
      link.amountCents != null ? Number(link.amountCents) : parseKzToCents(parsed.data.amount)
    const amountCheck = validateAmountCents(amountCents)
    if (!amountCheck.ok) return fail(amountCheck.message)

    const phone = normalizeMomenuPhone(parsed.data.phone)
    if (!phone) return fail('Usa um número angolano válido, por exemplo 923 456 789.')

    const name = parsed.data.customerName.trim() || null
    let nif = parsed.data.customerNif.trim().toUpperCase() || null
    if (nif && !/^[A-Z0-9]{7,14}$/.test(nif)) {
      return fail('O NIF deve ter 9 a 14 caracteres alfanuméricos.')
    }
    if (!name) nif = null

    const result = await createPayment({
      userId: link.userId,
      method,
      amountCents: amountCheck.data,
      phone,
      description: link.title,
      reference: link.slug,
      customer: name || nif ? { name, nif } : null,
      linkId: link.id,
      source: 'checkout',
      idempotencyKey: `${link.id}:${parsed.data.idempotencyKey}`,
    })

    if (!result.ok) return fail(result.error)

    if (result.payment.status !== 'pending') {
      revalidatePath(`/pagar/${slug}`)
      revalidatePath('/app', 'layout')
    }

    return { ok: true, data: toCheckoutSummary(result.payment) }
  } catch (error) {
    console.error('[paguei:checkout] start payment failed', error)
    return fail('Não foi possível iniciar o pagamento agora. Tenta novamente.')
  }
}

export async function checkoutStatusAction(input: {
  paymentId: string
}): Promise<ActionResult<CheckoutSummary>> {
  const parsed = statusSchema.safeParse(input)
  if (!parsed.success) return fail('Pagamento inválido.')

  try {
    const [row] = await db
      .select()
      .from(payPayments)
      .where(eq(payPayments.id, parsed.data.paymentId))
      .limit(1)

    if (!row || !row.linkId) return fail('Pagamento não encontrado.')

    let payment: PaymentRow = row
    if (row.status === 'pending') {
      const synced = await syncPendingPayment(row)
      payment = synced.payment
      if (synced.changed) {
        revalidatePath('/app', 'layout')
        const [link] = await db
          .select({ slug: payLinks.slug })
          .from(payLinks)
          .where(eq(payLinks.id, row.linkId))
          .limit(1)
        if (link) revalidatePath(`/pagar/${link.slug}`)
      }
    }

    return { ok: true, data: toCheckoutSummary(payment) }
  } catch (error) {
    console.error('[paguei:checkout] status check failed', error)
    return fail('Não foi possível verificar o pagamento agora. Tenta novamente.')
  }
}
