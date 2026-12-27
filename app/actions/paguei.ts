'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { paymentLinks, profiles } from '@/lib/db/schema'
import { requireAccount } from '@/lib/paguei/account'
import {
  LINK_DESCRIPTION_MAX_LENGTH,
  LINK_TITLE_MAX_LENGTH,
  MAX_AMOUNT_CENTS,
  MOMENU_MIN_AMOUNT_CENTS,
} from '@/lib/paguei/constants'
import { formatKz, parseKzToCents } from '@/lib/paguei/format'
import { generateSlug } from '@/lib/paguei/ids'
import {
  isPayoutConfigured,
  isValidAngolanIban,
  isValidBeneficiaryNif,
  normalizeIban,
  normalizeNif,
} from '@/lib/paguei/split'
import { TAG_PATTERN, isValidTag, normalizeTag } from '@/lib/paguei/tags'
import type { ActionResult, LinkStatus, LinkSummary } from '@/lib/paguei/types'

const createLinkSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Dá um título ao link.')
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
  amount: z.string().trim().max(24, 'Valor inválido.').optional().default(''),
})

const cancelLinkSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[0-9a-fA-F-]{36}$/, 'Link inválido.'),
})

const updateProfileSchema = z.object({
  tag: z.string().trim().min(1, 'Escolhe o teu @paguei.').max(24, 'O @ é demasiado longo.'),
  phone: z.string().trim().max(24, 'Número demasiado longo.').optional().default(''),
  payoutIban: z.string().trim().max(40, 'IBAN demasiado longo.').optional().default(''),
  payoutName: z.string().trim().max(120, 'Nome demasiado longo.').optional().default(''),
  payoutNif: z.string().trim().max(20, 'NIF demasiado longo.').optional().default(''),
})

class PaymentError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PaymentError'
  }
}

function fail(error: string): { ok: false; error: string } {
  return { ok: false, error }
}

function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Dados inválidos.'
}

function pgErrorCode(error: unknown): string | undefined {
  let current: unknown = error
  for (let depth = 0; depth < 4 && current; depth += 1) {
    if (typeof current === 'object' && current !== null && 'code' in current) {
      const code = (current as { code?: unknown }).code
      if (typeof code === 'string') return code
    }
    current =
      typeof current === 'object' && current !== null && 'cause' in current
        ? (current as { cause?: unknown }).cause
        : undefined
  }
  return undefined
}

function logServerError(scope: string, error: unknown) {
  console.error(`[paguei] ${scope}`, error)
}

function serializeLink(link: typeof paymentLinks.$inferSelect): LinkSummary {
  return {
    id: link.id,
    slug: link.slug,
    title: link.title,
    description: link.description,
    amountCents: link.amountCents,
    status: link.status as LinkStatus,
    createdAt: link.createdAt.toISOString(),
    paidAt: link.paidAt ? link.paidAt.toISOString() : null,
    paidAmountCents: link.paidAmountCents,
    paidByName: link.paidByName,
    path: `/pagar/${link.slug}`,
  }
}

export async function createLinkAction(input: {
  title: string
  description?: string
  amount?: string
}): Promise<ActionResult<{ link: LinkSummary }>> {
  const parsed = createLinkSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const rawAmount = parsed.data.amount.trim()
  let amountCents: number | null = null
  if (rawAmount) {
    amountCents = parseKzToCents(rawAmount)
    if (amountCents === null || amountCents <= 0) {
      return fail('Valor inválido. Usa, por exemplo, 5.000,00 ou deixa em branco para valor livre.')
    }
    if (amountCents < MOMENU_MIN_AMOUNT_CENTS) {
      return fail(`O valor mínimo por pagamento é ${formatKz(MOMENU_MIN_AMOUNT_CENTS)}.`)
    }
    if (amountCents > MAX_AMOUNT_CENTS) {
      return fail(`O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`)
    }
  }

  const account = await requireAccount()
  if (!isPayoutConfigured(account.profile)) {
    return fail(
      'Antes de criares links, preenche os teus dados de recebimento (IBAN, nome do beneficiário e NIF) na tua conta.',
    )
  }

  try {
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const slug = generateSlug(8)
      const [created] = await db
        .insert(paymentLinks)
        .values({
          userId: account.user.id,
          slug,
          title: parsed.data.title,
          description: parsed.data.description ? parsed.data.description : null,
          amountCents,
        })
        .onConflictDoNothing()
        .returning()

      if (created) {
        revalidatePath('/app/receber')
        revalidatePath('/app')
        return { ok: true, data: { link: serializeLink(created) } }
      }
    }

    return fail('Não foi possível gerar o link agora. Tenta novamente.')
  } catch (error) {
    logServerError('create-link', error)
    return fail('Não foi possível criar o link agora. Tenta novamente.')
  }
}

export async function cancelLinkAction(input: {
  id: string
}): Promise<ActionResult<{ id: string }>> {
  const parsed = cancelLinkSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const account = await requireAccount()

  try {
    const [cancelled] = await db
      .update(paymentLinks)
      .set({ status: 'cancelled', updatedAt: new Date() })
      .where(
        and(
          eq(paymentLinks.id, parsed.data.id),
          eq(paymentLinks.userId, account.user.id),
          eq(paymentLinks.status, 'active'),
        ),
      )
      .returning({ id: paymentLinks.id })

    if (!cancelled) return fail('Este link já não pode ser cancelado.')

    revalidatePath('/app/receber')
    revalidatePath('/app')
    revalidatePath('/pagar', 'layout')
    return { ok: true, data: { id: cancelled.id } }
  } catch (error) {
    logServerError('cancel-link', error)
    return fail('Não foi possível cancelar o link agora. Tenta novamente.')
  }
}

function normalizeAngolanPhone(raw: string): string | null {
  const compact = raw.replace(/[\s\-().]/g, '')
  if (!compact) return null

  let local = compact
  if (local.startsWith('+244')) local = local.slice(4)
  else if (local.startsWith('244')) local = local.slice(3)

  if (!/^9\d{8}$/.test(local)) {
    throw new PaymentError('Usa um número angolano válido, por exemplo +244 923 456 789.')
  }
  return `+244${local}`
}

export async function updateProfileAction(input: {
  tag: string
  phone?: string
  payoutIban?: string
  payoutName?: string
  payoutNif?: string
}): Promise<
  ActionResult<{
    tag: string
    phone: string | null
    payoutIban: string | null
    payoutName: string | null
    payoutNif: string | null
  }>
> {
  const parsed = updateProfileSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const tag = normalizeTag(parsed.data.tag)
  if (!isValidTag(tag)) {
    return fail('O @ deve ter 3 a 20 caracteres: letras minúsculas, números e _.')
  }

  let phone: string | null
  try {
    phone = normalizeAngolanPhone(parsed.data.phone)
  } catch (error) {
    if (error instanceof PaymentError) return fail(error.message)
    throw error
  }

  const rawIban = normalizeIban(parsed.data.payoutIban)
  const payoutName = parsed.data.payoutName.trim()
  const payoutNif = normalizeNif(parsed.data.payoutNif)
  const hasAnyPayout = Boolean(rawIban || payoutName || payoutNif)

  let payoutIban: string | null = null
  let payoutNifValue: string | null = null

  if (hasAnyPayout) {
    if (!rawIban || !payoutName || !payoutNif) {
      return fail('Preenche o IBAN, o nome do beneficiário e o NIF para receberes pagamentos.')
    }
    if (!isValidAngolanIban(rawIban)) {
      return fail('IBAN inválido. Usa um IBAN angolano no formato AO + 23 dígitos.')
    }
    if (payoutName.length < 2) {
      return fail('Indica o nome do titular da conta.')
    }
    if (!isValidBeneficiaryNif(payoutNif)) {
      return fail('NIF inválido. Usa o NIF real do beneficiário, com 9 a 14 caracteres.')
    }
    payoutIban = rawIban
    payoutNifValue = payoutNif
  }

  const account = await requireAccount()

  try {
    const [updated] = await db
      .update(profiles)
      .set({
        tag,
        phone,
        payoutIban,
        payoutName: hasAnyPayout ? payoutName : null,
        payoutNif: payoutNifValue,
      })
      .where(eq(profiles.userId, account.user.id))
      .returning({
        tag: profiles.tag,
        phone: profiles.phone,
        payoutIban: profiles.payoutIban,
        payoutName: profiles.payoutName,
        payoutNif: profiles.payoutNif,
      })

    if (!updated) return fail('Não foi possível atualizar o teu perfil.')

    revalidatePath('/app/conta')
    revalidatePath('/app')
    revalidatePath('/app/receber')
    return { ok: true, data: updated }
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      return fail('Esse @ já está a ser usado. Escolhe outro.')
    }
    logServerError('update-profile', error)
    return fail('Não foi possível guardar as alterações agora. Tenta novamente.')
  }
}
