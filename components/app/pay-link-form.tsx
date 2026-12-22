'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Check,
  CircleAlert,
  Loader2,
  Wallet,
} from 'lucide-react'
import { payLinkAction } from '@/app/actions/paguei'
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
import type { PayReceipt } from '@/lib/paguei/types'
import { cn } from '@/lib/utils'

const QUICK_AMOUNTS = [500_000, 1_000_000, 2_500_000, 5_000_000]

export function PayLinkForm({
  slug,
  amountCents,
  balanceCents,
}: {
  slug: string
  amountCents: number | null
  balanceCents: number
}) {
  const router = useRouter()
  const isOpenAmount = amountCents == null

  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [receipt, setReceipt] = useState<PayReceipt | null>(null)
  const keyRef = useRef<string | null>(null)

  const parsedCents = isOpenAmount
    ? amount.trim() === ''
      ? null
      : parseKzToCents(amount)
    : amountCents

  const invalidEntered =
    isOpenAmount &&
    amount.trim() !== '' &&
    (parsedCents === null || parsedCents <= 0 || parsedCents < MIN_AMOUNT_CENTS || parsedCents > MAX_AMOUNT_CENTS)
  const exceedsBalance = parsedCents !== null && parsedCents > balanceCents

  let amountHint = 'Escreve o valor que queres pagar.'
  if (isOpenAmount && amount.trim() !== '') {
    if (parsedCents === null || parsedCents <= 0) {
      amountHint = 'Valor inválido. Usa, por exemplo, 5.000,00.'
    } else if (parsedCents < MIN_AMOUNT_CENTS) {
      amountHint = 'O valor mínimo é Kz 1,00.'
    } else if (parsedCents > MAX_AMOUNT_CENTS) {
      amountHint = `O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`
    } else if (parsedCents > balanceCents) {
      amountHint = `Saldo insuficiente. Tens ${formatKz(balanceCents)} disponíveis.`
    } else {
      amountHint = `Vais pagar ${formatKz(parsedCents)} do teu saldo.`
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError(null)

    if (isOpenAmount) {
      if (parsedCents === null || parsedCents <= 0) {
        setError('Escreve o valor que queres pagar.')
        return
      }
      if (parsedCents < MIN_AMOUNT_CENTS) {
        setError('O valor mínimo é Kz 1,00.')
        return
      }
      if (parsedCents > MAX_AMOUNT_CENTS) {
        setError(`O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`)
        return
      }
    }

    if (parsedCents !== null && parsedCents > balanceCents) {
      setError(`Saldo insuficiente. Tens ${formatKz(balanceCents)} disponíveis.`)
      return
    }

    setPending(true)
    if (!keyRef.current) keyRef.current = newIdempotencyKey()

    try {
      const result = await payLinkAction({
        slug,
        amount: isOpenAmount ? amount.trim() : '',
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
      setError('Não foi possível concluir o pagamento. Verifica a ligação e tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  if (receipt) {
    return (
      <div role="status" aria-live="polite" className="animate-pop">
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
          <Check className="size-6" strokeWidth={2.8} />
        </span>
        <p className="mt-4 text-xs font-semibold tracking-[0.18em] text-brand uppercase">
          Pagamento concluído
        </p>
        <h2 className="mt-2 font-display text-4xl leading-none font-extrabold tracking-[-0.05em] text-ink">
          Pago.
        </h2>
        <p className="mt-4 font-display text-3xl leading-none font-extrabold tracking-[-0.04em] break-words text-ink">
          {formatKz(receipt.amountCents)}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          O pagamento de <strong className="font-semibold text-ink">{receipt.title}</strong>{' '}
          já está com {receipt.recipientName} (@{receipt.recipientTag}).
        </p>

        <dl className="mt-5 flex flex-col gap-2.5 border-t border-dashed border-border pt-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Referência</dt>
            <dd className="font-mono text-xs font-semibold text-ink">{receipt.reference}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Data</dt>
            <dd className="font-medium text-ink">{formatDateTime(receipt.paidAt)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Novo saldo</dt>
            <dd className="font-display font-extrabold text-ink">
              {formatKz(receipt.newBalanceCents)}
            </dd>
          </div>
        </dl>

        <Link
          href="/app"
          className={cn(
            buttonVariants({ size: 'lg' }),
            'mt-6 h-11 w-full rounded-xl px-5 text-sm font-semibold sm:w-auto',
          )}
        >
          Ir para o meu painel
          <ArrowRight className="size-4" />
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {error ? (
        <Alert
          variant="destructive"
          className="border-destructive/30 bg-destructive/5 text-destructive"
        >
          <CircleAlert className="size-4" />
          <AlertTitle>Não foi possível pagar</AlertTitle>
          <AlertDescription className="text-destructive/90">{error}</AlertDescription>
        </Alert>
      ) : null}

      {isOpenAmount ? (
        <div>
          <label htmlFor="pay-amount" className="text-sm font-semibold text-ink">
            Quanto queres pagar?
          </label>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-display text-base font-extrabold text-muted-foreground">
              Kz
            </span>
            <Input
              id="pay-amount"
              name="amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value.slice(0, 18))}
              placeholder="0,00"
              autoComplete="off"
              disabled={pending}
              aria-invalid={invalidEntered || exceedsBalance}
              aria-describedby="pay-amount-hint"
              className="h-14 rounded-xl bg-background pr-3.5 pl-12 font-display text-2xl font-extrabold tracking-[-0.02em] md:text-2xl"
            />
          </div>
          <p
            id="pay-amount-hint"
            className={cn(
              'mt-1.5 text-xs leading-relaxed',
              invalidEntered || exceedsBalance
                ? 'font-medium text-destructive'
                : 'text-muted-foreground',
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
      ) : (
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-sm font-semibold text-ink">Total a pagar</span>
          <span className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
            {formatKz(amountCents)}
          </span>
        </div>
      )}

      <div className="flex items-center gap-3 rounded-2xl border border-ink/15 bg-background/70 p-3.5">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold text-gold-foreground">
          <Wallet className="size-[18px]" strokeWidth={2.4} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-ink">Saldo Paguei</p>
          <p className="text-xs text-muted-foreground">
            Disponível: {formatKz(balanceCents)}
          </p>
        </div>
        <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-brand-foreground">
          <Check className="size-3" strokeWidth={3} />
        </span>
      </div>

      {exceedsBalance ? (
        <p className="rounded-xl border border-destructive/20 bg-destructive/5 px-3.5 py-3 text-sm leading-relaxed text-destructive">
          Saldo insuficiente. Tens {formatKz(balanceCents)} disponíveis. Podes{' '}
          <Link
            href="/app/carregar"
            className="font-semibold underline decoration-destructive/40 underline-offset-2 hover:decoration-destructive"
          >
            carregar saldo
          </Link>{' '}
          ou pagar com Multicaixa Express ou referência bancária.
        </p>
      ) : null}

      <Button
        type="submit"
        disabled={pending || invalidEntered || exceedsBalance}
        className="h-12 w-full rounded-xl text-base font-semibold"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            A processar pagamento...
          </>
        ) : parsedCents && parsedCents >= MIN_AMOUNT_CENTS ? (
          `Pagar ${formatKz(parsedCents)}`
        ) : (
          'Pagar agora'
        )}
      </Button>

      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        O valor sai do teu saldo Paguei na hora e fica registado no teu extrato.
      </p>
    </form>
  )
}
