'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  Loader2,
  LockKeyhole,
  UserRound,
} from 'lucide-react'
import { transferAction } from '@/app/actions/paguei'
import { InitialsAvatar } from '@/components/brand/avatar'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  MAX_AMOUNT_CENTS,
  MIN_AMOUNT_CENTS,
} from '@/lib/paguei/constants'
import {
  formatCentsForInput,
  formatDateTime,
  formatKz,
  parseKzToCents,
} from '@/lib/paguei/format'
import { newIdempotencyKey } from '@/lib/paguei/ids'
import type { TransferReceipt } from '@/lib/paguei/types'
import { cn } from '@/lib/utils'

const QUICK_AMOUNTS = [500_000, 1_000_000, 2_500_000, 5_000_000]

export function TransferForm({ balanceCents }: { balanceCents: number }) {
  const router = useRouter()
  const [recipient, setRecipient] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [receipt, setReceipt] = useState<TransferReceipt | null>(null)
  const keyRef = useRef<string | null>(null)

  const parsedCents = parseKzToCents(amount)

  let amountHint = 'Mínimo Kz 1,00.'
  let amountHintIsError = false
  if (amount.trim() !== '') {
    if (parsedCents === null) {
      amountHint = 'Formato inválido. Usa, por exemplo, 12.500,00.'
      amountHintIsError = true
    } else if (parsedCents <= 0) {
      amountHint = 'Escreve um valor maior do que zero.'
      amountHintIsError = true
    } else if (parsedCents < MIN_AMOUNT_CENTS) {
      amountHint = 'O valor mínimo é Kz 1,00.'
      amountHintIsError = true
    } else if (parsedCents > MAX_AMOUNT_CENTS) {
      amountHint = `O valor máximo por transferência é ${formatKz(MAX_AMOUNT_CENTS)}.`
      amountHintIsError = true
    } else if (parsedCents > balanceCents) {
      amountHint = `Saldo insuficiente. Tens ${formatKz(balanceCents)} disponíveis.`
      amountHintIsError = true
    } else {
      amountHint = `Saldo depois da transferência: ${formatKz(balanceCents - parsedCents)}.`
    }
  }

  function resetForNewTransfer() {
    setReceipt(null)
    setRecipient('')
    setAmount('')
    setNote('')
    setError(null)
    keyRef.current = newIdempotencyKey()
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setError(null)
    if (recipient.trim().length < 2) {
      setError('Indica para quem estás a transferir: um @paguei ou um email.')
      return
    }
    if (parsedCents === null || parsedCents <= 0) {
      setError('Escreve um valor válido, por exemplo 12.500,00.')
      return
    }
    if (parsedCents < MIN_AMOUNT_CENTS) {
      setError('O valor mínimo é Kz 1,00.')
      return
    }
    if (parsedCents > MAX_AMOUNT_CENTS) {
      setError(`O valor máximo por transferência é ${formatKz(MAX_AMOUNT_CENTS)}.`)
      return
    }
    if (parsedCents > balanceCents) {
      setError(`Saldo insuficiente. Tens ${formatKz(balanceCents)} disponíveis.`)
      return
    }

    setPending(true)
    if (!keyRef.current) keyRef.current = newIdempotencyKey()

    try {
      const result = await transferAction({
        recipient: recipient.trim(),
        amount: amount.trim(),
        note: note.trim(),
        idempotencyKey: keyRef.current,
      })

      if (!result.ok) {
        setError(result.error)
        return
      }

      keyRef.current = null
      setReceipt(result.data)
      router.refresh()
    } catch {
      setError('Não foi possível confirmar a transferência. Verifica a ligação e tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  if (receipt) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="animate-pop rounded-[1.7rem] border border-border bg-surface p-6 sm:p-8"
      >
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
          <Check className="size-7" strokeWidth={2.8} />
        </span>
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-brand uppercase">
          Transferência concluída
        </p>
        <h2 className="mt-2 font-display text-3xl leading-none font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
          Transferência feita.
        </h2>
        <p className="mt-5 font-display text-[2.4rem] leading-none font-extrabold tracking-[-0.05em] break-words text-ink sm:text-5xl">
          {formatKz(receipt.amountCents)}
        </p>

        <div className="mt-6 flex items-center gap-3 rounded-2xl border border-border bg-background/60 p-3.5">
          <InitialsAvatar
            name={receipt.recipientName}
            tone={receipt.recipientKind === 'paguei' ? 'ink' : 'gold'}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold text-ink">{receipt.recipientName}</p>
            <p className="truncate text-sm text-muted-foreground">@{receipt.recipientTag}</p>
          </div>
          <span className="shrink-0 rounded-full border border-ink/12 px-2.5 py-1 text-[0.65rem] font-semibold tracking-[0.1em] text-muted-foreground uppercase">
            {receipt.recipientKind === 'paguei' ? 'Conta Paguei' : 'Conta externa'}
          </span>
        </div>

        {receipt.note ? (
          <p className="mt-3 rounded-2xl bg-accent px-4 py-3 text-sm text-ink">
            <span className="font-semibold">Nota:</span> {receipt.note}
          </p>
        ) : null}

        <dl className="mt-6 flex flex-col gap-3 border-t border-dashed border-border pt-5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Referência</dt>
            <dd className="font-mono text-xs font-semibold text-ink">{receipt.reference}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Data</dt>
            <dd className="font-medium text-ink">{formatDateTime(receipt.createdAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Novo saldo</dt>
            <dd className="font-display font-extrabold text-ink">
              {formatKz(receipt.newBalanceCents)}
            </dd>
          </div>
        </dl>

        <div className="mt-7 flex flex-col gap-3 border-t border-dashed border-border pt-6 sm:flex-row">
          <Button
            type="button"
            onClick={resetForNewTransfer}
            className="h-11 rounded-xl px-5 text-sm font-semibold"
          >
            Nova transferência
          </Button>
          <Link
            href="/app/atividade"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'h-11 rounded-xl px-5 text-sm font-semibold',
            )}
          >
            Ver extrato
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[1.7rem] border border-border bg-surface p-5 sm:p-7"
    >
      <div className="flex flex-col gap-6">
        {error ? (
          <Alert
            variant="destructive"
            className="border-destructive/30 bg-destructive/5 text-destructive"
          >
            <CircleAlert className="size-4" />
            <AlertTitle>Não foi possível transferir</AlertTitle>
            <AlertDescription className="text-destructive/90">{error}</AlertDescription>
          </Alert>
        ) : null}

        <div>
          <label htmlFor="recipient" className="text-sm font-semibold text-ink">
            Para quem?
          </label>
          <div className="relative mt-2">
            <UserRound className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted-foreground" />
            <Input
              id="recipient"
              name="recipient"
              type="text"
              value={recipient}
              onChange={(event) => setRecipient(event.target.value)}
              placeholder="@ana_manuel ou ana@email.com"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={120}
              disabled={pending}
              aria-invalid={Boolean(error)}
              aria-describedby="recipient-hint"
              className="h-12 rounded-xl bg-background pr-3.5 pl-10 text-base md:text-base"
            />
          </div>
          <p id="recipient-hint" className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Escreve o @paguei ou o email de outra conta Paguei. O dinheiro entra
            na carteira dessa pessoa no mesmo instante.
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="amount" className="text-sm font-semibold text-ink">
              Valor
            </label>
            <span className="text-xs text-muted-foreground">
              Disponível: {formatKz(balanceCents)}
            </span>
          </div>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-display text-base font-extrabold text-muted-foreground">
              Kz
            </span>
            <Input
              id="amount"
              name="amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value.slice(0, 18))}
              placeholder="0,00"
              autoComplete="off"
              disabled={pending}
              aria-invalid={amountHintIsError}
              aria-describedby="amount-hint"
              className="h-14 rounded-xl bg-background pr-3.5 pl-12 font-display text-2xl font-extrabold tracking-[-0.02em] md:text-2xl"
            />
          </div>
          <p
            id="amount-hint"
            className={cn(
              'mt-1.5 text-xs leading-relaxed',
              amountHintIsError ? 'font-medium text-destructive' : 'text-muted-foreground',
            )}
          >
            {amountHint}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK_AMOUNTS.map((value) => {
              const selected = parsedCents === value
              const label = formatCentsForInput(value).replace(',00', '')
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(formatCentsForInput(value))}
                  aria-pressed={selected}
                  disabled={pending}
                  className={cn(
                    'h-8 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60',
                    selected
                      ? 'border-ink bg-ink text-surface'
                      : 'border-border bg-background/60 text-ink hover:bg-accent',
                  )}
                >
                  Kz {label}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label htmlFor="note" className="text-sm font-semibold text-ink">
            Nota <span className="font-normal text-muted-foreground">(opcional)</span>
          </label>
          <Input
            id="note"
            name="note"
            type="text"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ex.: Almoço de ontem"
            autoComplete="off"
            maxLength={140}
            disabled={pending}
            className="mt-2 h-11 rounded-xl bg-background px-3.5 text-base md:text-base"
          />
        </div>

        <div className="flex flex-col gap-4 border-t border-dashed border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
            <LockKeyhole className="mt-0.5 size-3.5 shrink-0" />
            O valor sai do teu saldo na hora e fica registado com uma referência.
          </p>
          <Button
            type="submit"
            disabled={pending}
            className="h-12 w-full rounded-xl px-6 text-base font-semibold sm:w-auto"
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                A transferir...
              </>
            ) : (
              <>
                Transferir agora
                <ArrowUpRight className="size-4" strokeWidth={2.5} />
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
