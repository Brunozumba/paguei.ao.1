'use client'

import { useEffect, useState } from 'react'
import {
  Check,
  CircleAlert,
  ExternalLink,
  Landmark,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import {
  checkoutStatusAction,
  startLinkPaymentAction,
} from '@/app/actions/checkout'
import { CopyButton } from '@/components/pay/copy-button'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatKz } from '@/lib/pay/format'
import type { CheckoutSummary } from '@/lib/pay/types'
import { cn } from '@/lib/utils'

type CheckoutLink = {
  slug: string
  title: string
  description: string | null
  amountCents: number | null
}

function newKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

function MethodTile({
  active,
  onClick,
  icon: Icon,
  title,
  hint,
}: {
  active: boolean
  onClick: () => void
  icon: typeof Smartphone
  title: string
  hint: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        active
          ? 'border-ink bg-ink text-paper'
          : 'border-border bg-surface text-ink hover:border-ink/40',
      )}
    >
      <Icon className={cn('mt-0.5 size-4 shrink-0', active ? 'text-paper' : 'text-muted-foreground')} />
      <span>
        <span className="block text-sm font-semibold">{title}</span>
        <span
          className={cn(
            'mt-0.5 block text-xs leading-relaxed',
            active ? 'text-paper/70' : 'text-muted-foreground',
          )}
        >
          {hint}
        </span>
      </span>
    </button>
  )
}

export function CheckoutClient({
  link,
  merchantName,
  embed,
}: {
  link: CheckoutLink
  merchantName: string
  embed: boolean
}) {
  const [method, setMethod] = useState<'mcx' | 'reference'>('mcx')
  const [amount, setAmount] = useState('')
  const [phone, setPhone] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerNif, setCustomerNif] = useState('')
  const [idempotencyKey, setIdempotencyKey] = useState(newKey)
  const [payment, setPayment] = useState<CheckoutSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const fixedAmount = link.amountCents != null
  const amountCents = fixedAmount ? Number(link.amountCents) : null

  useEffect(() => {
    if (!payment || payment.status !== 'pending') return
    let cancelled = false
    const tick = async () => {
      try {
        const result = await checkoutStatusAction({ paymentId: payment.id })
        if (!cancelled && result.ok) {
          setPayment((previous) =>
            previous && previous.id === result.data.id ? result.data : previous,
          )
        }
      } catch {
        // A transient polling failure should not interrupt the checkout.
      }
    }
    const interval = setInterval(tick, 5000)
    return () => {
      cancelled = true
      clearInterval(interval)
    }
  }, [payment])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)
    const attemptKey = idempotencyKey
    try {
      const result = await startLinkPaymentAction({
        slug: link.slug,
        amount,
        method,
        phone,
        customerName,
        customerNif,
        idempotencyKey: attemptKey,
      })
      if (!result.ok) {
        setError(result.error)
        setIdempotencyKey(newKey())
        return
      }
      setPayment(result.data)
      setIdempotencyKey(newKey())
    } catch {
      setError('Não foi possível iniciar o pagamento agora. Tenta novamente.')
      setIdempotencyKey(newKey())
    } finally {
      setPending(false)
    }
  }

  function reset() {
    setPayment(null)
    setError(null)
    setIdempotencyKey(newKey())
  }

  if (payment?.status === 'paid') {
    return (
      <div className="animate-[paguei-rise_0.4s_ease-out] flex flex-col items-center px-5 py-10 text-center sm:px-8">
        <span className="inline-flex size-14 items-center justify-center rounded-full bg-money-soft text-money">
          <Check className="size-7" strokeWidth={2.5} />
        </span>
        <p className="mt-5 font-mono text-[0.68rem] tracking-[0.14em] text-money uppercase">
          Pagamento confirmado
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-[-0.03em] text-ink">
          {formatKz(payment.amountCents)}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">{payment.description}</p>
        <p className="mt-5 max-w-sm text-sm leading-relaxed text-muted-foreground">
          O pagamento foi recebido por {merchantName} e o valor segue imediatamente para a conta
          bancária do comerciante.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
          {payment.invoiceUrl ? (
            <a
              href={payment.invoiceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-semibold text-paper transition-colors hover:bg-ink/85 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              Ver fatura
              <ExternalLink className="size-4" />
            </a>
          ) : null}
          <Button type="button" variant="outline" onClick={reset} className="h-10 rounded-lg">
            Fazer outro pagamento
          </Button>
        </div>
        <p className="mt-8 font-mono text-[0.65rem] text-muted-foreground">
          {payment.id}
        </p>
        {!embed ? (
          <a
            href="/"
            className="mt-4 text-xs font-medium text-muted-foreground underline decoration-border underline-offset-4 hover:text-ink"
          >
            Pagamentos por Paguei
          </a>
        ) : null}
      </div>
    )
  }

  if (payment && payment.status === 'pending') {
    const isReference = payment.method === 'reference'
    return (
      <div className="px-5 py-7 sm:px-8">
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-warning-soft px-3 py-1 font-mono text-[0.65rem] tracking-wide text-warning uppercase">
            <span aria-hidden="true" className="size-1.5 animate-blink rounded-full bg-warning" />
            {isReference ? 'A aguardar pagamento' : 'Pedido enviado'}
          </span>
          <span className="font-mono text-sm font-semibold tabular-nums text-ink">
            {formatKz(payment.amountCents)}
          </span>
        </div>

        <h1 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-ink">
          {isReference ? 'Paga com estes dados' : 'Confirma no teu Multicaixa Express'}
        </h1>

        {isReference && payment.entity && payment.referenceNumber ? (
          <>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              Abre o ATM ou o homebanking, escolhe pagamentos por referência e introduz:
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="label-mono text-muted-foreground">Entidade</p>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <p className="font-mono text-lg font-semibold text-ink">{payment.entity}</p>
                  <CopyButton value={payment.entity} ariaLabel="Copiar entidade" />
                </div>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="label-mono text-muted-foreground">Referência</p>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <p className="font-mono text-lg font-semibold break-all text-ink">
                    {payment.referenceNumber}
                  </p>
                  <CopyButton value={payment.referenceNumber} ariaLabel="Copiar referência" />
                </div>
              </div>
              <div className="rounded-xl border border-border bg-background/60 p-3">
                <p className="label-mono text-muted-foreground">Prazo</p>
                <p className="mt-1 font-mono text-lg font-semibold text-ink">
                  {payment.dueDate ?? '—'}
                </p>
              </div>
            </div>
          </>
        ) : (
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            Enviámos o pedido de <strong className="font-medium text-ink">{formatKz(payment.amountCents)}</strong>{' '}
            para o teu telemóvel. Abre a app do teu banco e autoriza o pagamento no Multicaixa
            Express.
          </p>
        )}

        <div className="mt-5 flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" />
          A verificar automaticamente. Esta página atualiza assim que o pagamento for confirmado.
        </div>

        <button
          type="button"
          onClick={reset}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-muted-foreground underline decoration-border underline-offset-4 hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <RefreshCw className="size-3.5" />
          Escolher outro método de pagamento
        </button>
      </div>
    )
  }

  if (payment?.status === 'failed') {
    return (
      <div className="px-5 py-9 text-center sm:px-8">
        <span className="inline-flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <CircleAlert className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-ink">
          O pagamento não foi concluído
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          O pedido foi recusado ou expirou
          {payment.failureReason ? (
            <>
              {' '}
              (<span className="font-mono text-xs">{payment.failureReason}</span>)
            </>
          ) : null}
          . Não foste cobrado. Podes tentar novamente com outro número ou método.
        </p>
        <Button type="button" onClick={reset} className="mt-5 h-10 rounded-lg">
          Tentar novamente
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="px-5 py-6 sm:px-8 sm:py-7" noValidate>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-[0.65rem] tracking-[0.14em] text-muted-foreground uppercase">
            {merchantName}
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-[-0.03em] text-balance text-ink">
            {link.title}
          </h1>
          {link.description ? (
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{link.description}</p>
          ) : null}
        </div>
        {fixedAmount && amountCents != null ? (
          <div className="shrink-0 text-right">
            <p className="label-mono text-muted-foreground">Total</p>
            <p className="mt-0.5 text-xl font-semibold tracking-[-0.03em] tabular-nums text-ink">
              {formatKz(amountCents)}
            </p>
          </div>
        ) : null}
      </div>

      <div className="mt-6 flex flex-col gap-4">
        {error ? (
          <Alert variant="destructive" className="border-destructive/30 bg-destructive/5">
            <CircleAlert className="size-4" />
            <AlertTitle>Não foi possível pagar</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {!fixedAmount ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="checkout-amount">Valor a pagar (Kz)</Label>
            <Input
              id="checkout-amount"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              inputMode="decimal"
              placeholder="Ex.: 5.000,00"
              required
              disabled={pending}
              className="h-11 rounded-lg bg-background px-3 text-base md:text-base"
            />
          </div>
        ) : null}

        <fieldset>
          <legend className="label-mono text-muted-foreground">Como queres pagar?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <MethodTile
              active={method === 'mcx'}
              onClick={() => setMethod('mcx')}
              icon={Smartphone}
              title="Multicaixa Express"
              hint="Recebes o pedido no telemóvel e autorizas na app do banco."
            />
            <MethodTile
              active={method === 'reference'}
              onClick={() => setMethod('reference')}
              icon={Landmark}
              title="Referência bancária"
              hint="Pagas no ATM ou homebanking com entidade e referência."
            />
          </div>
        </fieldset>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="checkout-phone">Telemóvel</Label>
          <Input
            id="checkout-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="923 456 789"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
            disabled={pending}
            className="h-11 rounded-lg bg-background px-3 text-base md:text-base"
          />
          <p className="text-xs text-muted-foreground">
            {method === 'mcx'
              ? 'O pedido de pagamento é enviado para este número.'
              : 'A referência fica associada a este número.'}
          </p>
        </div>

        <details className="rounded-xl border border-border bg-background/50">
          <summary className="cursor-pointer list-none px-3.5 py-3 text-sm font-medium text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
            Adicionar NIF para fatura <span className="text-muted-foreground">(opcional)</span>
          </summary>
          <div className="grid gap-3 border-t border-border px-3.5 py-3.5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="checkout-name">Nome</Label>
              <Input
                id="checkout-name"
                value={customerName}
                onChange={(event) => setCustomerName(event.target.value)}
                maxLength={120}
                disabled={pending}
                className="h-10 rounded-lg bg-surface px-3 text-base md:text-base"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="checkout-nif">NIF</Label>
              <Input
                id="checkout-nif"
                value={customerNif}
                onChange={(event) => setCustomerNif(event.target.value)}
                maxLength={20}
                disabled={pending || !customerName.trim()}
                className="h-10 rounded-lg bg-surface px-3 text-base md:text-base"
              />
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground sm:col-span-2">
              Sem NIF real, a fatura sai a Consumidor Final.
            </p>
          </div>
        </details>

        <Button
          type="submit"
          disabled={pending}
          className="h-12 w-full rounded-xl text-base font-semibold"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              A iniciar pagamento...
            </>
          ) : fixedAmount && amountCents != null ? (
            `Pagar ${formatKz(amountCents)}`
          ) : (
            'Continuar para pagamento'
          )}
        </Button>

        <p className="flex items-start justify-center gap-1.5 text-center text-[0.7rem] leading-relaxed text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
          Pagamento processado via Multicaixa e MoMenu. O valor é liquidado diretamente ao
          comerciante.
        </p>
      </div>
    </form>
  )
}
