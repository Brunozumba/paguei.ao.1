'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowUpRight,
  Check,
  CircleAlert,
  Link2,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { createLinkAction } from '@/app/actions/paguei'
import { CopyButton } from '@/components/app/copy-button'
import { LinkStatusBadge } from '@/components/app/link-status-badge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  LINK_DESCRIPTION_MAX_LENGTH,
  LINK_TITLE_MAX_LENGTH,
  MAX_AMOUNT_CENTS,
  MOMENU_MIN_AMOUNT_CENTS,
} from '@/lib/paguei/constants'
import { formatKz, parseKzToCents } from '@/lib/paguei/format'
import { computeSplit } from '@/lib/paguei/split'
import type { LinkSummary } from '@/lib/paguei/types'
import { cn } from '@/lib/utils'

export function LinkCreator({ payoutReady }: { payoutReady: boolean }) {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [created, setCreated] = useState<LinkSummary | null>(null)

  const parsedAmount = amount.trim() === '' ? null : parseKzToCents(amount)
  const amountInvalid =
    amount.trim() !== '' &&
    (parsedAmount === null ||
      parsedAmount <= 0 ||
      parsedAmount < MOMENU_MIN_AMOUNT_CENTS ||
      parsedAmount > MAX_AMOUNT_CENTS)

  function resetForm() {
    setCreated(null)
    setTitle('')
    setAmount('')
    setDescription('')
    setError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    setError(null)

    if (title.trim().length < 2) {
      setError('Dá um título ao link, por exemplo «Flyer da loja».')
      return
    }
    if (amountInvalid) {
      setError(
        parsedAmount === null
          ? 'Valor inválido. Usa, por exemplo, 5.000,00 ou deixa em branco para valor livre.'
          : `O valor tem de estar entre ${formatKz(MOMENU_MIN_AMOUNT_CENTS)} e ${formatKz(MAX_AMOUNT_CENTS)}.`,
      )
      return
    }

    setPending(true)
    try {
      const result = await createLinkAction({
        title: title.trim(),
        amount: amount.trim(),
        description: description.trim(),
      })

      if (!result.ok) {
        setError(result.error)
        return
      }

      setCreated(result.data.link)
      router.refresh()
      toast.success('Link criado. Já podes copiar e partilhar.')
    } catch {
      setError('Não foi possível criar o link agora. Verifica a ligação e tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  if (!payoutReady) {
    return (
      <div className="rounded-[1.7rem] border border-gold/60 bg-gold/15 p-5 sm:p-7">
        <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
          <Link2 className="size-5" strokeWidth={2.4} />
        </span>
        <h2 className="mt-4 font-display text-2xl leading-[1.02] font-extrabold tracking-[-0.035em] text-balance text-ink">
          Primeiro, o teu IBAN.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-pretty text-muted-foreground">
          Para criares links, indica na tua conta o IBAN, o nome do beneficiário e o
          NIF. É para lá que a MoMenu envia o valor de cada pagamento, automaticamente.
        </p>
        <Link
          href="/app/conta"
          className={cn(
            buttonVariants({ size: 'lg' }),
            'mt-5 h-11 rounded-xl px-5 text-sm font-semibold',
          )}
        >
          Configurar dados de recebimento
          <ArrowUpRight className="size-4" />
        </Link>
      </div>
    )
  }

  if (created) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="animate-pop rounded-[1.7rem] border border-border bg-surface p-5 sm:p-7"
      >
        <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
          <Check className="size-6" strokeWidth={2.8} />
        </span>
        <p className="mt-4 text-xs font-semibold tracking-[0.18em] text-brand uppercase">
          Link pronto
        </p>
        <h2 className="mt-2 font-display text-2xl leading-[1.02] font-extrabold tracking-[-0.035em] text-balance text-ink sm:text-3xl">
          {created.title}
        </h2>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <LinkStatusBadge status={created.status} />
          <span className="font-display text-lg font-extrabold tracking-[-0.02em] text-ink">
            {created.amountCents != null ? formatKz(created.amountCents) : 'Valor livre'}
          </span>
        </div>

        {created.description ? (
          <p className="mt-3 text-sm leading-relaxed text-pretty text-muted-foreground">
            {created.description}
          </p>
        ) : null}

        <div className="mt-5 rounded-2xl border border-border bg-background/60 p-3">
          <p className="text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Endereço do link
          </p>
          <p className="mt-1 truncate font-mono text-xs text-ink">{created.path}</p>
          <CopyButton
            absolutePath={created.path}
            label="Copiar link"
            copiedLabel="Link copiado"
            variant="default"
            size="lg"
            className="mt-3 h-10 w-full rounded-xl text-sm font-semibold"
            toastMessage="Link copiado. Já podes colar no WhatsApp."
          />
          <p className="mt-2 text-center text-[0.68rem] text-muted-foreground">
            O botão copia o endereço completo, pronto a partilhar.
          </p>
        </div>

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <Link
            href={created.path}
            target="_blank"
            rel="noreferrer"
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              'h-10 justify-center rounded-xl px-4 text-sm font-semibold',
            )}
          >
            Abrir link
            <ArrowUpRight className="size-4" />
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={resetForm}
            className="h-10 rounded-xl px-4 text-sm font-semibold"
          >
            <Sparkles className="size-4" />
            Criar outro link
          </Button>
        </div>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[1.7rem] border border-border bg-surface p-5 sm:p-6"
    >
      <div className="flex items-center gap-3">
        <span className="inline-flex size-10 items-center justify-center rounded-xl bg-gold text-gold-foreground">
          <Link2 className="size-[18px]" strokeWidth={2.4} />
        </span>
        <div>
          <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-ink">
            Novo link
          </h2>
          <p className="text-xs text-muted-foreground">Leva menos de um minuto.</p>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-5">
        {error ? (
          <Alert
            variant="destructive"
            className="border-destructive/30 bg-destructive/5 text-destructive"
          >
            <CircleAlert className="size-4" />
            <AlertTitle>Não foi possível criar o link</AlertTitle>
            <AlertDescription className="text-destructive/90">{error}</AlertDescription>
          </Alert>
        ) : null}

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="link-title" className="text-sm font-semibold text-ink">
              Título
            </label>
            <span className="text-[0.68rem] text-muted-foreground">
              {title.length}/{LINK_TITLE_MAX_LENGTH}
            </span>
          </div>
          <Input
            id="link-title"
            name="title"
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Ex.: Flyer da loja"
            maxLength={LINK_TITLE_MAX_LENGTH}
            autoComplete="off"
            disabled={pending}
            aria-invalid={Boolean(error)}
            required
            className="mt-2 h-11 rounded-xl bg-background px-3.5 text-base md:text-base"
          />
        </div>

        <div>
          <label htmlFor="link-amount" className="text-sm font-semibold text-ink">
            Valor <span className="font-normal text-muted-foreground">(opcional)</span>
          </label>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-display text-sm font-extrabold text-muted-foreground">
              Kz
            </span>
            <Input
              id="link-amount"
              name="amount"
              type="text"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value.slice(0, 18))}
              placeholder="0,00"
              autoComplete="off"
              disabled={pending}
              aria-invalid={amountInvalid}
              aria-describedby="link-amount-hint"
              className="h-11 rounded-xl bg-background pr-3.5 pl-11 text-base md:text-base"
            />
          </div>
          <p
            id="link-amount-hint"
            className={cn(
              'mt-1.5 text-xs leading-relaxed',
              amountInvalid ? 'font-medium text-destructive' : 'text-muted-foreground',
            )}
          >
            {amount.trim() === ''
              ? `Deixa em branco para valor livre (mínimo ${formatKz(MOMENU_MIN_AMOUNT_CENTS)}): quem paga escolhe quanto enviar.`
              : amountInvalid
                ? 'Valor inválido. Usa, por exemplo, 5.000,00.'
                : `Vão pagar ${formatKz(parsedAmount ?? 0)} — recebes ${formatKz(
                    computeSplit(parsedAmount ?? 0).beneficiaryCents,
                  )} na tua conta.`}
          </p>
        </div>

        <div>
          <div className="flex items-baseline justify-between gap-3">
            <label htmlFor="link-description" className="text-sm font-semibold text-ink">
              Descrição <span className="font-normal text-muted-foreground">(opcional)</span>
            </label>
            <span className="text-[0.68rem] text-muted-foreground">
              {description.length}/{LINK_DESCRIPTION_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="link-description"
            name="description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Ex.: Flyer A5 impresso, entrega em Luanda."
            maxLength={LINK_DESCRIPTION_MAX_LENGTH}
            rows={3}
            disabled={pending}
            className="mt-2 min-h-24 w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-base leading-relaxed outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
          />
        </div>

        <Button
          type="submit"
          disabled={pending}
          className="h-11 w-full rounded-xl text-sm font-semibold"
        >
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              A criar link...
            </>
          ) : (
            <>
              <Link2 className="size-4" />
              Criar link de pagamento
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
