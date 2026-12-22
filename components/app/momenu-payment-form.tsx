'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  Check,
  CircleAlert,
  Clock,
  Landmark,
  Loader2,
  LockKeyhole,
  Smartphone,
} from 'lucide-react'
import {
  startLinkPaymentAction,
  startTopUpAction,
  verifyMomenuPaymentAction,
} from '@/app/actions/momenu'
import { CopyButton } from '@/components/app/copy-button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { MAX_AMOUNT_CENTS, MOMENU_MIN_AMOUNT_CENTS } from '@/lib/paguei/constants'
import {
  formatCentsForInput,
  formatDateTime,
  formatKz,
  parseKzToCents,
} from '@/lib/paguei/format'
import { newIdempotencyKey } from '@/lib/paguei/ids'
import type { MomenuMethod, PaymentIntentSummary } from '@/lib/paguei/types'
import { cn } from '@/lib/utils'

const TOPUP_QUICK_AMOUNTS = [100_000, 500_000, 1_000_000, 2_500_000]
const LINK_QUICK_AMOUNTS = [500_000, 1_000_000, 2_500_000, 5_000_000]

const METHODS: {
  value: MomenuMethod
  label: string
  hint: string
  icon: typeof Smartphone
}[] = [
  {
    value: 'mcx',
    label: 'Multicaixa Express',
    hint: 'Confirmas na app do teu banco.',
    icon: Smartphone,
  },
  {
    value: 'reference',
    label: 'Referência bancária',
    hint: 'Pagas no ATM ou no homebanking.',
    icon: Landmark,
  },
]

function phoneDigits(raw: string): string {
  const digits = raw.replace(/\D/g, '')
  let local = digits.startsWith('244') ? digits.slice(3) : digits
  local = local.replace(/^0+/, '')
  return local
}

function formatPhoneInput(raw: string): string {
  const local = phoneDigits(raw).slice(0, 9)
  if (local.length <= 3) return local
  if (local.length <= 6) return `${local.slice(0, 3)} ${local.slice(3)}`
  return `${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`
}

function formatPhoneDisplay(normalized: string): string {
  const local = phoneDigits(normalized)
  if (!/^9\d{8}$/.test(local)) return normalized
  return `+244 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`
}

export function MomenuPaymentForm({
  kind,
  slug,
  amountCents = null,
  defaultPhone,
}: {
  kind: 'topup' | 'link'
  slug?: string
  amountCents?: number | null
  defaultPhone?: string | null
}) {
  const router = useRouter()
  const fixedCents = kind === 'link' && typeof amountCents === 'number' ? amountCents : null
  const isOpenAmount = fixedCents === null
  const quickAmounts = kind === 'topup' ? TOPUP_QUICK_AMOUNTS : LINK_QUICK_AMOUNTS

  const [amount, setAmount] = useState('')
  const [phone, setPhone] = useState(defaultPhone ? formatPhoneInput(defaultPhone) : '')
  const [method, setMethod] = useState<MomenuMethod>('mcx')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [payment, setPayment] = useState<PaymentIntentSummary | null>(null)
  const keyRef = useRef<string | null>(null)
  const autoCheckedRef = useRef(false)

  const parsedCents = isOpenAmount
    ? amount.trim() === ''
      ? null
      : parseKzToCents(amount)
    : fixedCents

  const amountIsInvalid =
    isOpenAmount &&
    amount.trim() !== '' &&
    (parsedCents === null ||
      parsedCents < MOMENU_MIN_AMOUNT_CENTS ||
      parsedCents > MAX_AMOUNT_CENTS)

  const phoneIsValid = /^9\d{8}$/.test(phoneDigits(phone))

  let amountHint = 'O valor mínimo é Kz 100,00.'
  if (isOpenAmount && amount.trim() !== '') {
    if (parsedCents === null || parsedCents <= 0) {
      amountHint = 'Valor inválido. Usa, por exemplo, 5.000,00.'
    } else if (parsedCents < MOMENU_MIN_AMOUNT_CENTS) {
      amountHint = 'O valor mínimo é Kz 100,00.'
    } else if (parsedCents > MAX_AMOUNT_CENTS) {
      amountHint = `O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`
    } else {
      amountHint =
        kind === 'topup'
          ? `Vais carregar ${formatKz(parsedCents)}.`
          : `Vais pagar ${formatKz(parsedCents)}.`
    }
  }

  function resetPayment() {
    setPayment(null)
    setError(null)
    setVerifying(false)
    autoCheckedRef.current = false
    keyRef.current = null
  }

  async function runVerify(paymentId: string, silent = false) {
    if (verifying) return
    setVerifying(true)
    try {
      const result = await verifyMomenuPaymentAction({ paymentId })
      if (!result.ok) {
        if (!silent) setError(result.error)
        return
      }
      setPayment(result.data)
      if (result.data.status === 'paid') {
        router.refresh()
      }
    } catch {
      if (!silent) {
        setError('Não foi possível verificar o pagamento agora. Tenta novamente.')
      }
    } finally {
      setVerifying(false)
    }
  }

  useEffect(() => {
    if (
      !payment ||
      payment.status !== 'pending' ||
      !payment.transactionId ||
      autoCheckedRef.current
    ) {
      return
    }
    autoCheckedRef.current = true
    const timer = window.setTimeout(() => {
      void runVerify(payment.id, true)
    }, 6000)
    return () => window.clearTimeout(timer)
    // Only re-run when the pending payment changes; runVerify reads the latest state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payment])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError(null)

    if (isOpenAmount) {
      if (parsedCents === null || parsedCents <= 0) {
        setError('Escreve o valor que queres pagar.')
        return
      }
      if (parsedCents < MOMENU_MIN_AMOUNT_CENTS) {
        setError('O valor mínimo é Kz 100,00.')
        return
      }
      if (parsedCents > MAX_AMOUNT_CENTS) {
        setError(`O valor máximo é ${formatKz(MAX_AMOUNT_CENTS)}.`)
        return
      }
    }

    if (!phoneIsValid) {
      setError('Usa um número angolano válido, por exemplo 923 456 789.')
      return
    }

    setPending(true)
    if (!keyRef.current) keyRef.current = newIdempotencyKey()

    try {
      const result =
        kind === 'topup'
          ? await startTopUpAction({
              amount: amount.trim(),
              method,
              phone,
              idempotencyKey: keyRef.current,
            })
          : await startLinkPaymentAction({
              slug: slug ?? '',
              amount: isOpenAmount ? amount.trim() : '',
              method,
              phone,
              idempotencyKey: keyRef.current,
            })

      if (!result.ok) {
        setError(result.error)
        keyRef.current = null
        return
      }

      if (result.data.status === 'failed') {
        setError('O pagamento não foi concluído. Confirma os dados e tenta novamente.')
        keyRef.current = null
        return
      }

      keyRef.current = null
      setPayment(result.data)
      if (result.data.status === 'paid') {
        router.refresh()
      }
    } catch {
      setError('Não foi possível iniciar o pagamento. Verifica a ligação e tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  if (payment && payment.status === 'paid') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="animate-pop rounded-[1.7rem] border border-border bg-surface p-5 sm:p-7"
      >
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
          <Check className="size-7" strokeWidth={2.8} />
        </span>
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-brand uppercase">
          Pagamento confirmado
        </p>
        <h2 className="mt-2 font-display text-3xl leading-none font-extrabold tracking-[-0.04em] text-ink sm:text-4xl">
          {kind === 'topup' ? 'Saldo carregado.' : 'Pagamento feito.'}
        </h2>
        <p className="mt-5 font-display text-[2.4rem] leading-none font-extrabold tracking-[-0.05em] break-words text-ink sm:text-5xl">
          {formatKz(payment.amountCents)}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          {kind === 'topup'
            ? 'O saldo já está na tua carteira Paguei.'
            : 'O teu pagamento foi confirmado e o link ficou marcado como pago.'}
        </p>

        <dl className="mt-6 flex flex-col gap-3 border-t border-dashed border-border pt-5 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Método</dt>
            <dd className="font-medium text-ink">
              {payment.method === 'mcx' ? 'Multicaixa Express' : 'Referência bancária'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Referência</dt>
            <dd className="font-mono text-xs font-semibold text-ink">
              {payment.referenceNumber ?? payment.transactionId ?? '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Data</dt>
            <dd className="font-medium text-ink">
              {payment.paidAt ? formatDateTime(payment.paidAt) : '—'}
            </dd>
          </div>
          {kind === 'topup' && payment.newBalanceCents != null ? (
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Novo saldo</dt>
              <dd className="font-display font-extrabold text-ink">
                {formatKz(payment.newBalanceCents)}
              </dd>
            </div>
          ) : null}
        </dl>

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
          {kind === 'topup' ? (
            <Link
              href="/app"
              className={cn(
                buttonVariants({ size: 'lg' }),
                'h-11 rounded-xl px-5 text-sm font-semibold',
              )}
            >
              Ir para o painel
              <ArrowRight className="size-4" />
            </Link>
          ) : (
            <Button
              type="button"
              onClick={() => router.refresh()}
              className="h-11 rounded-xl px-5 text-sm font-semibold"
            >
              Continuar
              <ArrowRight className="size-4" />
            </Button>
          )}
          {payment.invoiceUrl ? (
            <a
              href={payment.invoiceUrl}
              target="_blank"
              rel="noreferrer"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                'h-11 rounded-xl px-5 text-sm font-semibold',
              )}
            >
              Ver factura
            </a>
          ) : null}
          {kind === 'topup' ? (
            <Button
              type="button"
              variant="ghost"
              onClick={resetPayment}
              className="h-11 rounded-xl px-5 text-sm font-semibold"
            >
              Carregar mais
            </Button>
          ) : null}
        </div>
      </div>
    )
  }

  if (payment && payment.status === 'failed') {
    return (
      <div
        role="alert"
        className="rounded-[1.7rem] border border-destructive/25 bg-surface p-5 sm:p-7"
      >
        <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <CircleAlert className="size-7" strokeWidth={2.2} />
        </span>
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-destructive uppercase">
          Pagamento não concluído
        </p>
        <h2 className="mt-2 font-display text-3xl leading-none font-extrabold tracking-[-0.04em] text-ink">
          Não foi desta.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          O banco não confirmou este pagamento. Podes tentar novamente com o
          mesmo valor ou escolher outro método.
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Button
            type="button"
            onClick={resetPayment}
            className="h-11 rounded-xl px-5 text-sm font-semibold"
          >
            Tentar novamente
          </Button>
        </div>
      </div>
    )
  }

  if (payment && payment.status === 'pending') {
    const isReference = payment.method === 'reference'
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-[1.7rem] border border-border bg-surface p-5 sm:p-7"
      >
        <span
          className={cn(
            'inline-flex size-14 items-center justify-center rounded-2xl',
            isReference ? 'bg-gold text-gold-foreground' : 'bg-accent text-ink',
          )}
        >
          {isReference ? (
            <Landmark className="size-7" strokeWidth={2.2} />
          ) : (
            <Smartphone className="size-7" strokeWidth={2.2} />
          )}
        </span>
        <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-brand uppercase">
          A aguardar pagamento
        </p>
        <h2 className="mt-2 font-display text-3xl leading-none font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-4xl">
          {isReference ? 'Paga com esta referência.' : 'Confirma no teu telemóvel.'}
        </h2>

        <p className="mt-4 font-display text-3xl leading-none font-extrabold tracking-[-0.04em] break-words text-ink">
          {formatKz(payment.amountCents)}
        </p>

        {isReference ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Paga no ATM ou no Internet Banking com os dados abaixo. A
              confirmação chega automaticamente.
            </p>
            <dl className="mt-5 grid gap-3 rounded-2xl border border-border bg-background/70 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Entidade
                </dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-ink">
                  {payment.entity ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Referência
                </dt>
                <dd className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] break-all text-ink">
                  {payment.referenceNumber ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Valor
                </dt>
                <dd className="mt-1 font-semibold text-ink">
                  {formatKz(payment.amountCents)}
                </dd>
              </div>
              <div>
                <dt className="text-[0.68rem] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                  Validade
                </dt>
                <dd className="mt-1 font-semibold text-ink">
                  {payment.dueDate ?? '48 horas'}
                </dd>
              </div>
            </dl>
            {payment.referenceNumber ? (
              <CopyButton
                value={payment.referenceNumber}
                label="Copiar referência"
                copiedLabel="Referência copiada"
                variant="outline"
                size="sm"
                className="mt-3 h-9 rounded-full px-3.5 text-xs font-semibold"
                toastMessage="Referência copiada."
              />
            ) : null}
            <ol className="mt-5 flex flex-col gap-2.5 border-t border-dashed border-border pt-5 text-sm leading-relaxed text-muted-foreground">
              <li>1. Abre o teu ATM ou Internet Banking.</li>
              <li>2. Escolhe Pagamento de Serviços → Entidade e Referência.</li>
              <li>3. Introduz a entidade, a referência e o valor.</li>
            </ol>
          </>
        ) : (
          <>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Enviámos o pedido de pagamento para o Multicaixa Express do número{' '}
              <strong className="font-semibold text-ink">
                {formatPhoneDisplay(payment.phoneNumber ?? '')}
              </strong>
              . Abre a app do teu banco e autoriza o pagamento.
            </p>
            <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-border bg-background/70 p-4 text-sm leading-relaxed text-muted-foreground">
              <Clock className="mt-0.5 size-4 shrink-0 text-ink" />
              <span>
                O pedido pode demorar alguns segundos a aparecer no telemóvel.
                Mantém a app do banco aberta até confirmares.
              </span>
            </div>
          </>
        )}

        {error ? (
          <Alert
            variant="destructive"
            className="mt-4 border-destructive/30 bg-destructive/5 text-destructive"
          >
            <CircleAlert className="size-4" />
            <AlertDescription className="text-destructive/90">{error}</AlertDescription>
          </Alert>
        ) : null}

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <Button
            type="button"
            onClick={() => runVerify(payment.id)}
            disabled={verifying}
            className="h-11 rounded-xl px-5 text-sm font-semibold"
          >
            {verifying ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                A verificar...
              </>
            ) : (
              <>{isReference ? 'Já paguei · Verificar' : 'Já autorizei · Verificar'}</>
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={resetPayment}
            disabled={verifying}
            className="h-11 rounded-xl px-5 text-sm font-semibold"
          >
            Tentar outro método
          </Button>
        </div>

        <p className="mt-5 flex items-start gap-2 border-t border-dashed border-border pt-4 text-xs leading-relaxed text-muted-foreground">
          <Clock className="mt-0.5 size-3.5 shrink-0" />
          A confirmação é automática. Podes fechar esta página —{' '}
          {kind === 'topup'
            ? 'o saldo entra na tua carteira assim que o pagamento for confirmado.'
            : 'o link fica pago assim que o pagamento for confirmado.'}
        </p>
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
            <AlertTitle>Não foi possível continuar</AlertTitle>
            <AlertDescription className="text-destructive/90">{error}</AlertDescription>
          </Alert>
        ) : null}

        {isOpenAmount ? (
          <div>
            <label htmlFor="momenu-amount" className="text-sm font-semibold text-ink">
              {kind === 'topup' ? 'Quanto queres carregar?' : 'Quanto queres pagar?'}
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-display text-base font-extrabold text-muted-foreground">
                Kz
              </span>
              <Input
                id="momenu-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value.slice(0, 18))}
                placeholder="0,00"
                autoComplete="off"
                disabled={pending}
                aria-invalid={amountIsInvalid}
                aria-describedby="momenu-amount-hint"
                className="h-14 rounded-xl bg-background pr-3.5 pl-12 font-display text-2xl font-extrabold tracking-[-0.02em] md:text-2xl"
              />
            </div>
            <p
              id="momenu-amount-hint"
              className={cn(
                'mt-1.5 text-xs leading-relaxed',
                amountIsInvalid ? 'font-medium text-destructive' : 'text-muted-foreground',
              )}
            >
              {amountHint}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {quickAmounts.map((value) => {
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
          <div className="flex items-baseline justify-between gap-3 rounded-2xl border border-border bg-background/70 px-4 py-4">
            <span className="text-sm font-semibold text-ink">Total a pagar</span>
            <span className="font-display text-2xl font-extrabold tracking-[-0.03em] text-ink">
              {formatKz(fixedCents ?? 0)}
            </span>
          </div>
        )}

        <fieldset>
          <legend id="momenu-method-legend" className="text-sm font-semibold text-ink">
            Como queres pagar?
          </legend>
          <div
            className={cn(
              'mt-2 grid gap-2.5',
              kind === 'topup' && 'sm:grid-cols-2',
            )}
            role="radiogroup"
            aria-labelledby="momenu-method-legend"
          >
            {METHODS.map((option) => {
              const Icon = option.icon
              const selected = method === option.value
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setMethod(option.value)
                    setError(null)
                  }}
                  disabled={pending}
                  className={cn(
                    'flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60',
                    selected
                      ? 'border-brand bg-accent'
                      : 'border-border bg-background/60 hover:border-ink/25 hover:bg-background',
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex size-10 shrink-0 items-center justify-center rounded-xl',
                      selected
                        ? 'bg-brand text-brand-foreground'
                        : 'bg-gold text-gold-foreground',
                    )}
                  >
                    <Icon className="size-[18px]" strokeWidth={2.4} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-ink">
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                      {option.hint}
                    </span>
                  </span>
                  {selected ? (
                    <Check className="size-4 shrink-0 text-brand" strokeWidth={2.8} />
                  ) : null}
                </button>
              )
            })}
          </div>
        </fieldset>

        <div>
          <label htmlFor="momenu-phone" className="text-sm font-semibold text-ink">
            Número de telemóvel
          </label>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
              +244
            </span>
            <Input
              id="momenu-phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => setPhone(formatPhoneInput(event.target.value))}
              placeholder="923 456 789"
              disabled={pending}
              aria-invalid={phone.trim() !== '' && !phoneIsValid}
              aria-describedby="momenu-phone-hint"
              className="h-12 rounded-xl bg-background pr-3.5 pl-16 text-base md:text-base"
            />
          </div>
          <p id="momenu-phone-hint" className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Número angolano de 9 dígitos. É para este número que o pedido de
            pagamento é enviado.
          </p>
        </div>

        <div className="flex flex-col gap-3 border-t border-dashed border-border pt-5">
          <Button
            type="submit"
            disabled={pending}
            className="h-12 w-full rounded-xl text-base font-semibold"
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                A preparar pagamento...
              </>
            ) : method === 'mcx' ? (
              'Continuar com Multicaixa Express'
            ) : (
              'Gerar referência de pagamento'
            )}
          </Button>
          <p className="flex items-start justify-center gap-2 text-center text-xs leading-relaxed text-muted-foreground">
            <LockKeyhole className="mt-0.5 size-3.5 shrink-0" />
            Pagamentos processados pela MoMenu · Multicaixa Express e referência
            bancária.
          </p>
        </div>
      </div>
    </form>
  )
}
