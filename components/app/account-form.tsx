'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, CircleAlert, Landmark, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { updateProfileAction } from '@/app/actions/paguei'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatKz } from '@/lib/paguei/format'
import {
  computeSplit,
  isValidAngolanIban,
  isValidBeneficiaryNif,
  normalizeIban,
  normalizeNif,
} from '@/lib/paguei/split'
import { TAG_PATTERN, normalizeTag } from '@/lib/paguei/tags'

const EXAMPLE = computeSplit(1_000_000)

export function AccountForm({
  initialTag,
  initialPhone,
  initialPayoutIban,
  initialPayoutName,
  initialPayoutNif,
}: {
  initialTag: string
  initialPhone: string | null
  initialPayoutIban: string | null
  initialPayoutName: string | null
  initialPayoutNif: string | null
}) {
  const router = useRouter()
  const [tag, setTag] = useState(initialTag)
  const [phone, setPhone] = useState(initialPhone ?? '')
  const [payoutIban, setPayoutIban] = useState(initialPayoutIban ?? '')
  const [payoutName, setPayoutName] = useState(initialPayoutName ?? '')
  const [payoutNif, setPayoutNif] = useState(initialPayoutNif ?? '')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const cleanIban = normalizeIban(payoutIban)
  const cleanNif = normalizeNif(payoutNif)
  const ibanFilled = cleanIban.length > 0
  const ibanInvalid = ibanFilled && !isValidAngolanIban(cleanIban)
  const nifFilled = cleanNif.length > 0
  const nifInvalid = nifFilled && !isValidBeneficiaryNif(cleanNif)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return

    setError(null)
    setSuccess(null)

    const cleanTag = normalizeTag(tag)
    if (!TAG_PATTERN.test(cleanTag)) {
      setError('O @ deve ter 3 a 20 caracteres: letras minúsculas, números e _.')
      return
    }

    setPending(true)
    try {
      const result = await updateProfileAction({
        tag: cleanTag,
        phone: phone.trim(),
        payoutIban: payoutIban.trim(),
        payoutName: payoutName.trim(),
        payoutNif: payoutNif.trim(),
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setTag(result.data.tag)
      setPhone(result.data.phone ?? '')
      setPayoutIban(result.data.payoutIban ?? '')
      setPayoutName(result.data.payoutName ?? '')
      setPayoutNif(result.data.payoutNif ?? '')
      setSuccess(
        result.data.payoutIban
          ? 'Dados guardados. Já podes receber pagamentos no teu IBAN.'
          : 'Dados guardados.',
      )
      toast.success('Conta atualizada.')
      router.refresh()
    } catch {
      setError('Não foi possível guardar as alterações agora. Tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[1.7rem] border border-border bg-surface p-5 sm:p-6"
    >
      <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-ink">
        Dados do perfil
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        O nome e o email vêm do teu registo. Podes alterar o teu @paguei e o
        telefone.
      </p>

      <div className="mt-5 flex flex-col gap-5">
        {error ? (
          <Alert
            variant="destructive"
            className="border-destructive/30 bg-destructive/5 text-destructive"
          >
            <CircleAlert className="size-4" />
            <AlertTitle>Não foi possível guardar</AlertTitle>
            <AlertDescription className="text-destructive/90">{error}</AlertDescription>
          </Alert>
        ) : null}

        {success ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-lg border border-ink/10 bg-accent px-3.5 py-3 text-sm text-ink"
          >
            <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-gold text-gold-foreground">
              <Check className="size-3" strokeWidth={3} />
            </span>
            <span>{success}</span>
          </div>
        ) : null}

        <div>
          <label htmlFor="account-tag" className="text-sm font-semibold text-ink">
            O teu @paguei
          </label>
          <div className="relative mt-2">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 font-mono text-base font-semibold text-muted-foreground">
              @
            </span>
            <Input
              id="account-tag"
              name="tag"
              type="text"
              value={tag}
              onChange={(event) => {
                setTag(event.target.value.replace(/^@+/, '').toLowerCase())
                setSuccess(null)
              }}
              placeholder="o_teu_tag"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={20}
              disabled={pending}
              aria-invalid={Boolean(error)}
              aria-describedby="account-tag-hint"
              className="h-11 rounded-xl bg-background pr-3.5 pl-8 font-mono text-base md:text-base"
            />
          </div>
          <p id="account-tag-hint" className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            3 a 20 caracteres: letras minúsculas, números e _. Aparece nos teus
            links de pagamento.
          </p>
        </div>

        <div>
          <label htmlFor="account-phone" className="text-sm font-semibold text-ink">
            Telefone <span className="font-normal text-muted-foreground">(opcional)</span>
          </label>
          <Input
            id="account-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              setSuccess(null)
            }}
            placeholder="+244 923 456 789"
            maxLength={24}
            disabled={pending}
            aria-describedby="account-phone-hint"
            className="mt-2 h-11 rounded-xl bg-background px-3.5 text-base md:text-base"
          />
          <p id="account-phone-hint" className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
            Número angolano, com ou sem +244. Só tu vês este dado no painel.
          </p>
        </div>

        <div className="flex items-start gap-3 border-t border-dashed border-border pt-5">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-gold text-gold-foreground">
            <Landmark className="size-[18px]" strokeWidth={2.4} />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
              Dados de recebimento
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              O valor de cada pagamento é transferido automaticamente para este
              IBAN através do split da MoMenu. O dinheiro nunca fica retido no
              Paguei.
            </p>
          </div>
        </div>

        <div>
          <label htmlFor="account-iban" className="text-sm font-semibold text-ink">
            IBAN angolano
          </label>
          <Input
            id="account-iban"
            name="payoutIban"
            type="text"
            value={payoutIban}
            onChange={(event) => {
              setPayoutIban(event.target.value.toUpperCase())
              setSuccess(null)
            }}
            placeholder="AO06 0000 0000 0000 0000 0000 0"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={40}
            disabled={pending}
            aria-invalid={ibanInvalid}
            aria-describedby="account-iban-hint"
            className="mt-2 h-11 rounded-xl bg-background px-3.5 font-mono text-base md:text-base"
          />
          <p
            id="account-iban-hint"
            className={
              ibanInvalid
                ? 'mt-1.5 text-xs leading-relaxed font-medium text-destructive'
                : 'mt-1.5 text-xs leading-relaxed text-muted-foreground'
            }
          >
            {ibanInvalid
              ? 'IBAN inválido. Usa um IBAN angolano no formato AO + 23 dígitos.'
              : 'AO + 23 dígitos. A conta tem de ter o KWiK ativo.'}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="account-payout-name" className="text-sm font-semibold text-ink">
              Nome do beneficiário
            </label>
            <Input
              id="account-payout-name"
              name="payoutName"
              type="text"
              value={payoutName}
              onChange={(event) => {
                setPayoutName(event.target.value)
                setSuccess(null)
              }}
              placeholder="Titular da conta"
              autoComplete="name"
              maxLength={120}
              disabled={pending}
              className="mt-2 h-11 rounded-xl bg-background px-3.5 text-base md:text-base"
            />
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Tal como aparece na conta bancária. Sai na factura da comissão.
            </p>
          </div>

          <div>
            <label htmlFor="account-payout-nif" className="text-sm font-semibold text-ink">
              NIF do beneficiário
            </label>
            <Input
              id="account-payout-nif"
              name="payoutNif"
              type="text"
              value={payoutNif}
              onChange={(event) => {
                setPayoutNif(event.target.value.toUpperCase())
                setSuccess(null)
              }}
              placeholder="5417000000"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={20}
              disabled={pending}
              aria-invalid={nifInvalid}
              aria-describedby="account-payout-nif-hint"
              className="mt-2 h-11 rounded-xl bg-background px-3.5 font-mono text-base md:text-base"
            />
            <p
              id="account-payout-nif-hint"
              className={
                nifInvalid
                  ? 'mt-1.5 text-xs leading-relaxed font-medium text-destructive'
                  : 'mt-1.5 text-xs leading-relaxed text-muted-foreground'
              }
            >
              {nifInvalid
                ? 'NIF inválido. Usa o NIF real, com 9 a 14 caracteres.'
                : 'NIF real do titular, com 9 a 14 caracteres.'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-background/60 p-4">
          <p className="text-xs font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Exemplo · pagamento de {formatKz(EXAMPLE.grossCents)}
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div>
              <dt className="text-muted-foreground">MoMenu 2%</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {formatKz(EXAMPLE.momenuFeeCents)}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Paguei 2%</dt>
              <dd className="mt-0.5 font-semibold text-ink">
                {formatKz(EXAMPLE.pagueiFeeCents)}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted-foreground">Para o teu IBAN</dt>
              <dd className="mt-0.5 font-display text-base font-extrabold text-ink">
                {formatKz(EXAMPLE.beneficiaryCents)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex justify-end border-t border-dashed border-border pt-5">
          <Button
            type="submit"
            disabled={pending}
            className="h-11 w-full rounded-xl px-5 text-sm font-semibold sm:w-auto"
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                A guardar...
              </>
            ) : (
              <>
                <Save className="size-4" />
                Guardar alterações
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  )
}
