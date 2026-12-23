'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CircleAlert, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createDashboardPaymentAction } from '@/app/actions/merchant'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

function newKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}

export function NewPaymentForm() {
  const router = useRouter()
  const [method, setMethod] = useState<'mcx' | 'reference'>('mcx')
  const [amount, setAmount] = useState('')
  const [phone, setPhone] = useState('')
  const [description, setDescription] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerNif, setCustomerNif] = useState('')
  const [idempotencyKey] = useState(newKey)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      const result = await createDashboardPaymentAction({
        amount,
        method,
        phone,
        description,
        customerName,
        customerNif,
        idempotencyKey,
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success('Pagamento criado')
      router.push(`/app/pagamentos/${result.data.paymentId}`)
      router.refresh()
    } catch {
      setError('Não foi possível criar o pagamento agora. Tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      {error ? (
        <Alert variant="destructive" className="border-destructive/30 bg-destructive/5">
          <CircleAlert className="size-4" />
          <AlertTitle>Não foi possível criar o pagamento</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <fieldset>
        <legend className="label-mono text-muted-foreground">Método de pagamento</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {(
            [
              {
                value: 'mcx' as const,
                title: 'Multicaixa Express',
                hint: 'O cliente recebe o pedido no telemóvel e autoriza na app do banco.',
              },
              {
                value: 'reference' as const,
                title: 'Referência bancária',
                hint: 'Geramos entidade, referência e prazo para pagar no ATM ou homebanking.',
              },
            ]
          ).map((option) => {
            const active = method === option.value
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => setMethod(option.value)}
                aria-pressed={active}
                className={cn(
                  'rounded-xl border p-3.5 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                  active
                    ? 'border-ink bg-ink text-paper'
                    : 'border-border bg-surface text-ink hover:border-ink/40',
                )}
              >
                <span className="block text-sm font-semibold">{option.title}</span>
                <span
                  className={cn(
                    'mt-1 block text-xs leading-relaxed',
                    active ? 'text-paper/70' : 'text-muted-foreground',
                  )}
                >
                  {option.hint}
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="amount">Valor (Kz)</Label>
          <Input
            id="amount"
            name="amount"
            inputMode="decimal"
            placeholder="Ex.: 5.000,00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            className="h-11 rounded-lg bg-surface px-3 text-base md:text-base"
            required
            disabled={pending}
          />
          <p className="text-xs text-muted-foreground">Mínimo Kz 100,00. Sem taxa adicional do Paguei.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="phone">Telemóvel do cliente</Label>
          <Input
            id="phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="923 456 789"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            className="h-11 rounded-lg bg-surface px-3 text-base md:text-base"
            required
            disabled={pending}
          />
          <p className="text-xs text-muted-foreground">Número angolano que vai receber o pedido.</p>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">Descrição</Label>
        <Input
          id="description"
          name="description"
          placeholder="Ex.: Consultoria de marketing"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={160}
          className="h-11 rounded-lg bg-surface px-3 text-base md:text-base"
          disabled={pending}
        />
        <p className="text-xs text-muted-foreground">Aparece na fatura e no extrato do pagamento.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="customerName">Nome do cliente (opcional)</Label>
          <Input
            id="customerName"
            name="customerName"
            placeholder="Ex.: Ana Manuel"
            value={customerName}
            onChange={(event) => setCustomerName(event.target.value)}
            maxLength={120}
            className="h-11 rounded-lg bg-surface px-3 text-base md:text-base"
            disabled={pending}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="customerNif">NIF do cliente (opcional)</Label>
          <Input
            id="customerNif"
            name="customerNif"
            placeholder="Ex.: 5417012345"
            value={customerNif}
            onChange={(event) => setCustomerNif(event.target.value)}
            maxLength={20}
            className="h-11 rounded-lg bg-surface px-3 text-base md:text-base"
            disabled={pending || !customerName.trim()}
          />
          <p className="text-xs text-muted-foreground">
            Sem NIF real, a fatura sai a Consumidor Final.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground">
          Este pagamento aparece como origem <span className="font-mono">dashboard</span>.
        </p>
        <Button type="submit" disabled={pending} className="h-11 rounded-lg px-5 text-sm font-semibold">
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              A criar...
            </>
          ) : (
            'Criar pagamento'
          )}
        </Button>
      </div>
    </form>
  )
}
