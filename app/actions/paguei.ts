'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  paymentLinks,
  profiles,
  transactions,
  transfers,
  user as userTable,
  wallets,
} from '@/lib/db/schema'
import { ensureAccount, requireAccount } from '@/lib/paguei/account'
import {
  LINK_DESCRIPTION_MAX_LENGTH,
  LINK_TITLE_MAX_LENGTH,
  MAX_AMOUNT_CENTS,
  MIN_AMOUNT_CENTS,
  TRANSFER_NOTE_MAX_LENGTH,
} from '@/lib/paguei/constants'
import { formatKz, parseKzToCents } from '@/lib/paguei/format'
import { generateReference, generateSlug } from '@/lib/paguei/ids'
import { TAG_PATTERN, isValidTag, normalizeTag } from '@/lib/paguei/tags'
import type {
  ActionResult,
  LinkStatus,
  LinkSummary,
  PayReceipt,
  TransferReceipt,
} from '@/lib/paguei/types'

const idempotencySchema = z
  .string()
  .trim()
  .min(8, 'Pedido inválido. Tenta novamente.')
  .max(64, 'Pedido inválido. Tenta novamente.')
  .regex(/^[A-Za-z0-9-]+$/, 'Pedido inválido. Tenta novamente.')

const transferSchema = z.object({
  recipient: z
    .string()
    .trim()
    .min(2, 'Indica para quem estás a transferir.')
    .max(120, 'Contacto demasiado longo.'),
  amount: z
    .string()
    .trim()
    .min(1, 'Escreve o valor da transferência.')
    .max(24, 'Valor inválido.'),
  note: z
    .string()
    .trim()
    .max(
      TRANSFER_NOTE_MAX_LENGTH,
      `A nota deve ter no máximo ${TRANSFER_NOTE_MAX_LENGTH} caracteres.`,
    )
    .optional()
    .default(''),
  idempotencyKey: idempotencySchema,
})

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

const payLinkSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]{4,32}$/, 'Link inválido.'),
  amount: z.string().trim().max(24, 'Valor inválido.').optional().default(''),
  idempotencyKey: idempotencySchema,
})

const updateProfileSchema = z.object({
  tag: z.string().trim().min(1, 'Escolhe o teu @paguei.').max(24, 'O @ é demasiado longo.'),
  phone: z.string().trim().max(24, 'Número demasiado longo.').optional().default(''),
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

function toTransferReceipt(
  row: typeof transfers.$inferSelect,
  newBalanceCents: number,
): TransferReceipt {
  return {
    reference: row.reference,
    amountCents: row.amountCents,
    recipientName: row.recipientName,
    recipientTag: row.recipientTag,
    recipientKind: row.recipientKind === 'paguei' ? 'paguei' : 'external',
    note: row.note,
    createdAt: row.createdAt.toISOString(),
    newBalanceCents,
  }
}

type ResolvedRecipient =
  | { kind: 'paguei'; userId: string; name: string; tag: string }
  | { kind: 'external'; userId: null; name: string; tag: string }

async function resolveRecipient(
  raw: string,
  senderUserId: string,
): Promise<ResolvedRecipient> {
  const value = raw.trim()

  if (!value.startsWith('@') && value.includes('@')) {
    const email = value.toLowerCase()
    const [found] = await db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
      })
      .from(userTable)
      .where(sql`lower(${userTable.email}) = ${email}`)
      .limit(1)

    if (!found) throw new PaymentError('Não encontrámos nenhuma conta com esse email.')
    if (found.id === senderUserId) {
      throw new PaymentError('Não podes transferir para a tua própria conta.')
    }

    const account = await ensureAccount(found)
    return {
      kind: 'paguei',
      userId: account.user.id,
      name: account.user.name,
      tag: account.profile.tag,
    }
  }

  const tag = normalizeTag(value)
  if (!TAG_PATTERN.test(tag)) {
    throw new PaymentError('Indica um @paguei válido ou um email.')
  }

  const [profile] = await db
    .select({ userId: profiles.userId, tag: profiles.tag })
    .from(profiles)
    .where(eq(profiles.tag, tag))
    .limit(1)

  if (profile) {
    if (profile.userId === senderUserId) {
      throw new PaymentError('Não podes transferir para a tua própria conta.')
    }
    const [found] = await db
      .select({ id: userTable.id, name: userTable.name })
      .from(userTable)
      .where(eq(userTable.id, profile.userId))
      .limit(1)

    if (found) {
      return { kind: 'paguei', userId: found.id, name: found.name, tag: profile.tag }
    }
  }

  throw new PaymentError('Não encontrámos esse contacto no Paguei. Confirma o @ ou o email.')
}

export async function transferAction(input: {
  recipient: string
  amount: string
  note?: string
  idempotencyKey: string
}): Promise<ActionResult<TransferReceipt>> {
  const parsed = transferSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const amountCents = parseKzToCents(parsed.data.amount)
  if (amountCents === null || amountCents <= 0) {
    return fail('Valor inválido. Usa, por exemplo, 12.500,00.')
  }
  if (amountCents < MIN_AMOUNT_CENTS) return fail('O valor mínimo é Kz 1,00.')
  if (amountCents > MAX_AMOUNT_CENTS) {
    return fail(`O valor máximo por transferência é ${formatKz(MAX_AMOUNT_CENTS)}.`)
  }

  const account = await requireAccount()
  const userId = account.user.id
  const note = parsed.data.note ? parsed.data.note : null

  let recipient: ResolvedRecipient
  try {
    recipient = await resolveRecipient(parsed.data.recipient, userId)
  } catch (error) {
    if (error instanceof PaymentError) return fail(error.message)
    logServerError('transfer:resolve-recipient', error)
    return fail('Não foi possível verificar esse contacto agora. Tenta novamente.')
  }

  const idempotencyKey = parsed.data.idempotencyKey

  try {
    const receipt = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(transfers)
        .where(
          and(
            eq(transfers.senderUserId, userId),
            eq(transfers.idempotencyKey, idempotencyKey),
          ),
        )
        .limit(1)

      if (existing) {
        const [currentWallet] = await tx
          .select({ balanceCents: wallets.balanceCents })
          .from(wallets)
          .where(eq(wallets.userId, userId))
          .limit(1)
        return toTransferReceipt(existing, Number(currentWallet?.balanceCents ?? 0))
      }

      const [wallet] = await tx
        .select({ id: wallets.id, balanceCents: wallets.balanceCents })
        .from(wallets)
        .where(eq(wallets.userId, userId))
        .for('update')

      if (!wallet) throw new PaymentError('A tua carteira não está disponível.')

      const available = Number(wallet.balanceCents)
      if (available < amountCents) {
        throw new PaymentError(
          `Saldo insuficiente. Tens ${formatKz(available)} disponíveis.`,
        )
      }

      const reference = generateReference('PG')
      const nextBalance = available - amountCents

      const [debited] = await tx
        .update(wallets)
        .set({ balanceCents: nextBalance, updatedAt: new Date() })
        .where(eq(wallets.id, wallet.id))
        .returning({ balanceCents: wallets.balanceCents })

      const [transfer] = await tx
        .insert(transfers)
        .values({
          senderUserId: userId,
          recipientUserId: recipient.userId,
          recipientName: recipient.name,
          recipientTag: recipient.tag,
          recipientKind: recipient.kind,
          amountCents,
          note,
          reference,
          idempotencyKey,
        })
        .returning()

      await tx.insert(transactions).values({
        userId,
        walletId: wallet.id,
        type: 'transfer',
        direction: 'out',
        amountCents,
        description: `Transferência para ${recipient.name}`,
        counterpartyName: recipient.name,
        counterpartyTag: recipient.tag,
        reference,
        transferId: transfer.id,
        idempotencyKey: `transfer_out:${idempotencyKey}`,
      })

      if (recipient.kind === 'paguei') {
        await tx
          .insert(wallets)
          .values({ userId: recipient.userId })
          .onConflictDoNothing()

        const [recipientWallet] = await tx
          .update(wallets)
          .set({
            balanceCents: sql`${wallets.balanceCents} + ${amountCents}`,
            updatedAt: new Date(),
          })
          .where(eq(wallets.userId, recipient.userId))
          .returning({ id: wallets.id })

        if (!recipientWallet) throw new Error('recipient_wallet_missing')

        await tx.insert(transactions).values({
          userId: recipient.userId,
          walletId: recipientWallet.id,
          type: 'transfer',
          direction: 'in',
          amountCents,
          description: `Transferência de ${account.user.name}`,
          counterpartyName: account.user.name,
          counterpartyTag: account.profile.tag,
          reference,
          transferId: transfer.id,
          idempotencyKey: null,
        })
      }

      return toTransferReceipt(
        transfer,
        debited ? Number(debited.balanceCents) : nextBalance,
      )
    })

    revalidatePath('/app')
    revalidatePath('/app/atividade')
    revalidatePath('/app/transferir')
    revalidatePath('/app/receber')
    return { ok: true, data: receipt }
  } catch (error) {
    if (error instanceof PaymentError) return fail(error.message)

    if (pgErrorCode(error) === '23505') {
      const duplicate = await findTransferReceipt(userId, idempotencyKey)
      if (duplicate) return { ok: true, data: duplicate }
    }

    logServerError('transfer', error)
    return fail('Não foi possível concluir a transferência agora. Tenta novamente.')
  }
}

async function findTransferReceipt(
  userId: string,
  idempotencyKey: string,
): Promise<TransferReceipt | null> {
  try {
    const [existing] = await db
      .select()
      .from(transfers)
      .where(
        and(
          eq(transfers.senderUserId, userId),
          eq(transfers.idempotencyKey, idempotencyKey),
        ),
      )
      .limit(1)
    if (!existing) return null

    const [wallet] = await db
      .select({ balanceCents: wallets.balanceCents })
      .from(wallets)
      .where(eq(wallets.userId, userId))
      .limit(1)

    return toTransferReceipt(existing, Number(wallet?.balanceCents ?? 0))
  } catch (error) {
    logServerError('transfer:lookup-duplicate', error)
    return null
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
    if (amountCents < MIN_AMOUNT_CENTS) return fail('O valor mínimo é Kz 1,00.')
    if (amountCents > MAX_AMOUNT_CENTS) {
      return fail(`O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`)
    }
  }

  const account = await requireAccount()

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

export async function payLinkAction(input: {
  slug: string
  amount?: string
  idempotencyKey: string
}): Promise<ActionResult<PayReceipt>> {
  const parsed = payLinkSchema.safeParse(input)
  if (!parsed.success) return fail(firstIssue(parsed.error))

  const account = await requireAccount()
  const payerId = account.user.id
  const slug = parsed.data.slug

  try {
    const receipt = await db.transaction(async (tx) => {
      const [link] = await tx
        .select()
        .from(paymentLinks)
        .where(eq(paymentLinks.slug, slug))
        .for('update')

      if (!link) throw new PaymentError('Este link de pagamento não existe.')
      if (link.userId === payerId) {
        throw new PaymentError('Este link é teu. Partilha-o com quem te vai pagar.')
      }

      const [owner] = await tx
        .select({ name: userTable.name, tag: profiles.tag })
        .from(userTable)
        .innerJoin(profiles, eq(profiles.userId, userTable.id))
        .where(eq(userTable.id, link.userId))
        .limit(1)

      if (!owner) throw new PaymentError('Quem criou este link já não está disponível.')

      if (link.status === 'paid') {
        if (link.paidByUserId === payerId && link.paidAmountCents != null) {
          const [currentWallet] = await tx
            .select({ balanceCents: wallets.balanceCents })
            .from(wallets)
            .where(eq(wallets.userId, payerId))
            .limit(1)

          return {
            reference: link.paymentReference ?? '',
            amountCents: link.paidAmountCents,
            title: link.title,
            recipientName: owner.name,
            recipientTag: owner.tag,
            paidAt: (link.paidAt ?? link.updatedAt).toISOString(),
            newBalanceCents: Number(currentWallet?.balanceCents ?? 0),
            linkPath: `/pagar/${link.slug}`,
          }
        }
        throw new PaymentError('Este link já foi pago.')
      }

      if (link.status !== 'active') {
        throw new PaymentError('Este link já não está disponível para pagamento.')
      }

      let amountCents = link.amountCents
      if (amountCents == null) {
        const raw = parsed.data.amount.trim()
        if (!raw) throw new PaymentError('Escreve o valor que queres pagar.')
        const parsedAmount = parseKzToCents(raw)
        if (parsedAmount === null || parsedAmount <= 0) {
          throw new PaymentError('Valor inválido. Usa, por exemplo, 5.000,00.')
        }
        amountCents = parsedAmount
      }

      if (amountCents < MIN_AMOUNT_CENTS) throw new PaymentError('O valor mínimo é Kz 1,00.')
      if (amountCents > MAX_AMOUNT_CENTS) {
        throw new PaymentError(`O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`)
      }

      const [payerWallet] = await tx
        .select({ id: wallets.id, balanceCents: wallets.balanceCents })
        .from(wallets)
        .where(eq(wallets.userId, payerId))
        .for('update')

      if (!payerWallet) throw new PaymentError('A tua carteira não está disponível.')

      const available = Number(payerWallet.balanceCents)
      if (available < amountCents) {
        throw new PaymentError(
          `Saldo insuficiente. Tens ${formatKz(available)} disponíveis.`,
        )
      }

      const paidAt = new Date()
      const reference = generateReference('PAG')
      const nextBalance = available - amountCents

      const [debited] = await tx
        .update(wallets)
        .set({ balanceCents: nextBalance, updatedAt: paidAt })
        .where(eq(wallets.id, payerWallet.id))
        .returning({ balanceCents: wallets.balanceCents })

      await tx.insert(wallets).values({ userId: link.userId }).onConflictDoNothing()

      const [ownerWallet] = await tx
        .update(wallets)
        .set({
          balanceCents: sql`${wallets.balanceCents} + ${amountCents}`,
          updatedAt: paidAt,
        })
        .where(eq(wallets.userId, link.userId))
        .returning({ id: wallets.id })

      if (!ownerWallet) throw new Error('owner_wallet_missing')

      await tx
        .update(paymentLinks)
        .set({
          status: 'paid',
          paidAt,
          paidByUserId: payerId,
          paidByName: account.user.name,
          paidByTag: account.profile.tag,
          paidAmountCents: amountCents,
          paymentReference: reference,
          updatedAt: paidAt,
        })
        .where(eq(paymentLinks.id, link.id))

      await tx.insert(transactions).values({
        userId: payerId,
        walletId: payerWallet.id,
        type: 'payment_link',
        direction: 'out',
        amountCents,
        description: `Pagamento · ${link.title}`,
        counterpartyName: owner.name,
        counterpartyTag: owner.tag,
        reference,
        paymentLinkId: link.id,
        idempotencyKey: `paylink_out:${link.id}:${parsed.data.idempotencyKey}`,
      })

      await tx.insert(transactions).values({
        userId: link.userId,
        walletId: ownerWallet.id,
        type: 'payment_link',
        direction: 'in',
        amountCents,
        description: `Pagamento recebido · ${link.title}`,
        counterpartyName: account.user.name,
        counterpartyTag: account.profile.tag,
        reference,
        paymentLinkId: link.id,
        idempotencyKey: null,
      })

      return {
        reference,
        amountCents,
        title: link.title,
        recipientName: owner.name,
        recipientTag: owner.tag,
        paidAt: paidAt.toISOString(),
        newBalanceCents: debited ? Number(debited.balanceCents) : nextBalance,
        linkPath: `/pagar/${link.slug}`,
      }
    })

    revalidatePath(`/pagar/${slug}`)
    revalidatePath('/app')
    revalidatePath('/app/atividade')
    revalidatePath('/app/receber')
    return { ok: true, data: receipt }
  } catch (error) {
    if (error instanceof PaymentError) return fail(error.message)
    logServerError('pay-link', error)
    return fail('Não foi possível concluir o pagamento agora. Tenta novamente.')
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
}): Promise<ActionResult<{ tag: string; phone: string | null }>> {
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

  const account = await requireAccount()

  try {
    const [updated] = await db
      .update(profiles)
      .set({ tag, phone })
      .where(eq(profiles.userId, account.user.id))
      .returning({ tag: profiles.tag, phone: profiles.phone })

    if (!updated) return fail('Não foi possível atualizar o teu perfil.')

    revalidatePath('/app/conta')
    revalidatePath('/app')
    revalidatePath('/app/receber')
    return { ok: true, data: { tag: updated.tag, phone: updated.phone } }
  } catch (error) {
    if (pgErrorCode(error) === '23505') {
      return fail('Esse @ já está a ser usado. Escolhe outro.')
    }
    logServerError('update-profile', error)
    return fail('Não foi possível guardar as alterações agora. Tenta novamente.')
  }
}
