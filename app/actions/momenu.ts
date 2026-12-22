'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, gt } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { momenuPayments, paymentLinks } from '@/lib/db/schema'
import {
  createMomenuMcxPayment,
  createMomenuReferencePayment,
  getMomenuPaymentStatus,
  isMomenuConfigured,
  type CreateMomenuPaymentInput,
  type CreatedMomenuPayment,
} from '@/lib/momenu/client'
import { normalizeMomenuPhone } from '@/lib/momenu/phone'
import {
  applyMomenuPaymentConfirmation,
  getWalletBalanceCents,
  markMomenuPaymentFailed,
  toPaymentSummary,
  type MomenuPaymentRow,
} from '@/lib/momenu/settle'
import { getOptionalSession, requireAccount } from '@/lib/paguei/account'
import {
  LINK_PENDING_WINDOW_MINUTES,
  MAX_AMOUNT_CENTS,
  MOMENU_MIN_AMOUNT_CENTS,
} from '@/lib/paguei/constants'
import { formatKz, parseKzToCents } from '@/lib/paguei/format'
import type { ActionResult, PaymentIntentSummary } from '@/lib/paguei/types'

const NOT_CONFIGURED =
  'O motor de pagamento ainda não está configurado. Adiciona a chave da MoMenu para começar a receber pagamentos.'

const idempotencySchema = z
  .string()
  .trim()
  .min(8, 'Pedido inválido. Tenta novamente.')
  .max(64, 'Pedido inválido. Tenta novamente.')
  .regex(/^[A-Za-z0-9-]+$/, 'Pedido inválido. Tenta novamente.')

const methodSchema = z.enum(['mcx', 'reference'], {
  error: 'Escolhe um método de pagamento.',
})

const phoneSchema = z
  .string()
  .trim()
  .min(9, 'Indica o teu número de telemóvel.')
  .max(24, 'Número inválido.')

const amountInputSchema = z
  .string()
  .trim()
  .min(1, 'Escreve o valor que queres pagar.')
  .max(24, 'Valor inválido.')

const topUpSchema = z.object({
  amount: amountInputSchema,
  method: methodSchema,
  phone: phoneSchema,
  idempotencyKey: idempotencySchema,
})

const linkPaymentSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]{4,32}$/, 'Link inválido.'),
  amount: z.string().trim().max(24, 'Valor inválido.').optional().default(''),
  method: methodSchema,
  phone: phoneSchema,
  payerName: z.string().trim().max(80, 'Nome demasiado longo.').optional().default(''),
  idempotencyKey: idempotencySchema,
})

const verifySchema = z.object({
  paymentId: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F-]{36}$/, 'Pagamento inválido.'),
})

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error }
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Dados inválidos.'
}

function validateAmount(amountCents: number | null): string | null {
  if (amountCents === null || !Number.isFinite(amountCents) || amountCents <= 0) {
    return 'Valor inválido. Usa, por exemplo, 5.000,00.'
  }
  if (amountCents < MOMENU_MIN_AMOUNT_CENTS) return 'O valor mínimo é Kz 100,00.'
  if (amountCents > MAX_AMOUNT_CENTS) {
    return `O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`
  }
  return null
}

function revalidateWalletViews() {
  revalidatePath('/app')
  revalidatePath('/app/atividade')
  revalidatePath('/app/carregar')
  revalidatePath('/app/receber')
}

async function revalidateLinkPath(paymentLinkId: string | null) {
  if (!paymentLinkId) return
  const [link] = await db
    .select({ slug: paymentLinks.slug })
    .from(paymentLinks)
    .where(eq(paymentLinks.id, paymentLinkId))
    .limit(1)
  if (link) revalidatePath(`/pagar/${link.slug}`)
}

async function findPaymentByKey(userId: string, idempotencyKey: string) {
  const [row] = await db
    .select()
    .from(momenuPayments)
    .where(
      and(
        eq(momenuPayments.userId, userId),
        eq(momenuPayments.idempotencyKey, idempotencyKey),
      ),
    )
    .limit(1)
  return row ?? null
}

async function saveProviderData(
  paymentId: string,
  created: Extract<CreatedMomenuPayment, { ok: true }>,
): Promise<MomenuPaymentRow> {
  const [updated] = await db
    .update(momenuPayments)
    .set({
      transactionId: created.transactionId,
      operationId: created.operationId,
      referenceNumber: created.referenceNumber,
      entity: created.entity,
      dueDate: created.dueDate,
      invoiceUrl: created.invoiceUrl,
      updatedAt: new Date(),
    })
    .where(eq(momenuPayments.id, paymentId))
    .returning()
  return updated
}

async function executePayment(
  payment: MomenuPaymentRow,
  productName: string,
): Promise<
  | { ok: true; payment: MomenuPaymentRow; newBalanceCents: number | null }
  | { ok: false; error: string }
> {
  const input: CreateMomenuPaymentInput = {
    paymentId: payment.id,
    amountCents: Number(payment.amountCents),
    phone: payment.phoneNumber,
    productName,
  }

  const created =
    payment.method === 'mcx'
      ? await createMomenuMcxPayment(input)
      : await createMomenuReferencePayment(input)

  if (!created.ok) {
    await markMomenuPaymentFailed(payment.id, created.code ?? 'request_failed').catch(
      (error) => console.error('[paguei] mark-payment-failed', error),
    )
    return { ok: false, error: created.message }
  }

  let updated = await saveProviderData(payment.id, created)

  if (created.status === 'failed') {
    updated =
      (await markMomenuPaymentFailed(payment.id, created.failureReason ?? 'failed')) ??
      updated
  }

  if (created.status === 'paid') {
    const settled = await applyMomenuPaymentConfirmation(payment.id, {
      invoiceUrl: created.invoiceUrl,
    })
    if (settled) {
      updated = settled.payment
      return {
        ok: true,
        payment: updated,
        newBalanceCents: payment.kind === 'topup' ? settled.newBalanceCents : null,
      }
    }
  }

  const balance =
    payment.kind === 'topup' ? await getWalletBalanceCents(payment.userId) : null
  return { ok: true, payment: updated, newBalanceCents: balance }
}

export async function startTopUpAction(input: {
  amount: string
  method: 'mcx' | 'reference'
  phone: string
  idempotencyKey: string
}): Promise<ActionResult<PaymentIntentSummary>> {
  const parsed = topUpSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  if (!isMomenuConfigured()) return fail(NOT_CONFIGURED)

  const amountCents = parseKzToCents(parsed.data.amount)
  const amountError = validateAmount(amountCents)
  if (amountError || amountCents === null) return fail(amountError ?? 'Valor inválido.')

  const phone = normalizeMomenuPhone(parsed.data.phone)
  if (!phone) return fail('Usa um número angolano válido, por exemplo 923 456 789.')

  const account = await requireAccount()
  const userId = account.user.id
  const idempotencyKey = parsed.data.idempotencyKey

  try {
    const existing = await findPaymentByKey(userId, idempotencyKey)
    if (existing) {
      return {
        ok: true,
        data: toPaymentSummary(existing, Number(account.wallet.balanceCents)),
      }
    }

    const [created] = await db
      .insert(momenuPayments)
      .values({
        userId,
        kind: 'topup',
        method: parsed.data.method,
        amountCents,
        phoneNumber: phone,
        idempotencyKey,
      })
      .onConflictDoNothing()
      .returning()

    if (!created) {
      const duplicate = await findPaymentByKey(userId, idempotencyKey)
      if (duplicate) {
        return {
          ok: true,
          data: toPaymentSummary(duplicate, Number(account.wallet.balanceCents)),
        }
      }
      return fail('Não foi possível iniciar o carregamento. Tenta novamente.')
    }

    const outcome = await executePayment(created, 'Carregamento Paguei')
    if (!outcome.ok) return fail(outcome.error)

    if (outcome.payment.status === 'paid') revalidateWalletViews()

    const balance =
      outcome.newBalanceCents ?? (await getWalletBalanceCents(userId))
    return { ok: true, data: toPaymentSummary(outcome.payment, balance) }
  } catch (error) {
    console.error('[paguei] topup', error)
    return fail('Não foi possível iniciar o carregamento agora. Tenta novamente.')
  }
}

export async function startLinkPaymentAction(input: {
  slug: string
  amount?: string
  method: 'mcx' | 'reference'
  phone: string
  payerName?: string
  idempotencyKey: string
}): Promise<ActionResult<PaymentIntentSummary>> {
  const parsed = linkPaymentSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))
  if (!isMomenuConfigured()) return fail(NOT_CONFIGURED)

  const slug = parsed.data.slug

  try {
    const [link] = await db
      .select()
      .from(paymentLinks)
      .where(eq(paymentLinks.slug, slug))
      .limit(1)

    if (!link) return fail('Este link de pagamento não existe.')
    if (link.status === 'paid') return fail('Este link já foi pago.')
    if (link.status !== 'active') {
      return fail('Este link já não está disponível para pagamento.')
    }

    const amountCents =
      link.amountCents != null ? Number(link.amountCents) : parseKzToCents(parsed.data.amount)
    const amountError = validateAmount(amountCents)
    if (amountError || amountCents === null) return fail(amountError ?? 'Valor inválido.')

    const phone = normalizeMomenuPhone(parsed.data.phone)
    if (!phone) return fail('Usa um número angolano válido, por exemplo 923 456 789.')

    const session = await getOptionalSession().catch(() => null)
    let payerUserId: string | null = null
    let payerName: string | null = parsed.data.payerName.trim() || null

    if (session?.user) {
      if (session.user.id === link.userId) {
        return fail('Este link é teu. Partilha-o com quem te vai pagar.')
      }
      payerUserId = session.user.id
      payerName = session.user.name
    }

    const idempotencyKey = parsed.data.idempotencyKey

    const [existing] = await db
      .select()
      .from(momenuPayments)
      .where(
        and(
          eq(momenuPayments.userId, link.userId),
          eq(momenuPayments.paymentLinkId, link.id),
          eq(momenuPayments.idempotencyKey, idempotencyKey),
        ),
      )
      .limit(1)
    if (existing) return { ok: true, data: toPaymentSummary(existing, null) }

    const windowStart = new Date(
      Date.now() - LINK_PENDING_WINDOW_MINUTES * 60 * 1000,
    )
    const [pending] = await db
      .select({ id: momenuPayments.id })
      .from(momenuPayments)
      .where(
        and(
          eq(momenuPayments.paymentLinkId, link.id),
          eq(momenuPayments.status, 'pending'),
          gt(momenuPayments.createdAt, windowStart),
        ),
      )
      .limit(1)
    if (pending) {
      return fail(
        'Já existe um pagamento em curso para este link. Se já pagaste, verifica o estado desse pagamento; caso contrário, tenta novamente dentro de alguns minutos.',
      )
    }

    const [created] = await db
      .insert(momenuPayments)
      .values({
        userId: link.userId,
        kind: 'link',
        paymentLinkId: link.id,
        method: parsed.data.method,
        amountCents,
        phoneNumber: phone,
        idempotencyKey,
        payerName,
        payerUserId,
      })
      .onConflictDoNothing()
      .returning()

    if (!created) {
      const duplicate = await findPaymentByKey(link.userId, idempotencyKey)
      if (duplicate) return { ok: true, data: toPaymentSummary(duplicate, null) }
      return fail('Não foi possível iniciar o pagamento. Tenta novamente.')
    }

    const outcome = await executePayment(created, `Pagamento · ${link.title}`)
    if (!outcome.ok) return fail(outcome.error)

    if (outcome.payment.status === 'paid') {
      revalidatePath(`/pagar/${slug}`)
      revalidateWalletViews()
    }

    return { ok: true, data: toPaymentSummary(outcome.payment, null) }
  } catch (error) {
    console.error('[paguei] link-payment', error)
    return fail('Não foi possível iniciar o pagamento agora. Tenta novamente.')
  }
}

export async function verifyMomenuPaymentAction(input: {
  paymentId: string
}): Promise<ActionResult<PaymentIntentSummary>> {
  const parsed = verifySchema.safeParse(input)
  if (!parsed.success) return fail('Pagamento inválido.')

  try {
    const [payment] = await db
      .select()
      .from(momenuPayments)
      .where(eq(momenuPayments.id, parsed.data.paymentId))
      .limit(1)
    if (!payment) return fail('Pagamento não encontrado.')

    let balance: number | null = null
    if (payment.kind === 'topup') {
      const account = await requireAccount()
      if (account.user.id !== payment.userId) return fail('Pagamento não encontrado.')
      balance = Number(account.wallet.balanceCents)
    }

    if (payment.status !== 'pending') {
      return {
        ok: true,
        data: toPaymentSummary(payment, payment.kind === 'topup' ? balance : null),
      }
    }

    if (!payment.transactionId) {
      return { ok: true, data: toPaymentSummary(payment, balance) }
    }

    if (!isMomenuConfigured()) return fail(NOT_CONFIGURED)

    const status = await getMomenuPaymentStatus(payment.transactionId)
    if (!status.ok) {
      console.error('[paguei] verify-payment status error', status.code, status.message)
      return { ok: true, data: toPaymentSummary(payment, balance) }
    }

    if (status.status === 'paid') {
      const settled = await applyMomenuPaymentConfirmation(payment.id, {
        invoiceUrl: status.invoiceUrl,
      })
      if (settled) {
        if (payment.kind === 'link') {
          await revalidateLinkPath(payment.paymentLinkId)
        } else {
          revalidateWalletViews()
        }
        return {
          ok: true,
          data: toPaymentSummary(
            settled.payment,
            payment.kind === 'topup' ? settled.newBalanceCents : null,
          ),
        }
      }
    }

    if (status.status === 'failed') {
      const failed =
        (await markMomenuPaymentFailed(payment.id, status.failureReason ?? 'failed')) ??
        payment
      if (payment.kind === 'link') await revalidateLinkPath(payment.paymentLinkId)
      return { ok: true, data: toPaymentSummary(failed, balance) }
    }

    return { ok: true, data: toPaymentSummary(payment, balance) }
  } catch (error) {
    console.error('[paguei] verify-payment', error)
    return fail('Não foi possível verificar o pagamento agora. Tenta novamente.')
  }
}
