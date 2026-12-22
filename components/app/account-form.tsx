'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, CircleAlert, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'
import { updateProfileAction } from '@/app/actions/paguei'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TAG_PATTERN, normalizeTag } from '@/lib/paguei/tags'

export function AccountForm({
  initialTag,
  initialPhone,
}: {
  initialTag: string
  initialPhone: string | null
}) {
  const router = useRouter()
  const [tag, setTag] = useState(initialTag)
  const [phone, setPhone] = useState(initialPhone ?? '')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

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
      const result = await updateProfileAction({ tag: cleanTag, phone: phone.trim() })
      if (!result.ok) {
        setError(result.error)
        return
      }
      setTag(result.data.tag)
      setPhone(result.data.phone ?? '')
      setSuccess(
        result.data.phone
          ? 'Dados guardados. Já podes receber pelo novo @.'
          : 'Dados guardados.',
      )
      toast.success('Perfil atualizado.')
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
            3 a 20 caracteres: letras minúsculas, números e _. É por este @ que
            as outras pessoas te encontram no Paguei.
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
