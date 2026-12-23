'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff, KeyRound, Loader2, Plus, ShieldOff } from 'lucide-react'
import { toast } from 'sonner'
import { createApiKeyAction, revokeApiKeyAction } from '@/app/actions/merchant'
import { CopyButton } from '@/components/pay/copy-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatDateTime } from '@/lib/pay/format'

export type ApiKeyView = {
  id: string
  name: string
  secretKey: string
  publishableKey: string
  lastFour: string
  status: string
  createdAt: string
  lastUsedAt: string | null
}

function mask(secret: string) {
  return `${secret.slice(0, 8)}••••••••••••${secret.slice(-4)}`
}

export function ApiKeyCard({ apiKey, canRevoke }: { apiKey: ApiKeyView; canRevoke: boolean }) {
  const router = useRouter()
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [, startTransition] = useTransition()
  const active = apiKey.status === 'active'

  async function revoke() {
    setBusy(true)
    try {
      const result = await revokeApiKeyAction({ id: apiKey.id })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Chave desativada')
      startTransition(() => router.refresh())
    } finally {
      setBusy(false)
    }
  }

  return (
    <article
      className={
        active
          ? 'rounded-xl border border-border bg-surface p-5'
          : 'rounded-xl border border-dashed border-border bg-background/50 p-5'
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-lg bg-ink text-paper">
            <KeyRound className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink">{apiKey.name}</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Criada em {formatDateTime(apiKey.createdAt)}
              {apiKey.lastUsedAt ? ` · última utilização ${formatDateTime(apiKey.lastUsedAt)}` : ' · ainda não utilizada'}
            </p>
          </div>
        </div>
        <span
          className={
            active
              ? 'rounded-full bg-money-soft px-2.5 py-0.5 font-mono text-[0.62rem] tracking-wide text-money uppercase'
              : 'rounded-full bg-muted px-2.5 py-0.5 font-mono text-[0.62rem] tracking-wide text-muted-foreground uppercase'
          }
        >
          {active ? 'Ativa' : 'Desativada'}
        </span>
      </div>

      <dl className="mt-4 flex flex-col gap-3">
        <div>
          <dt className="label-mono text-muted-foreground">Chave secreta</dt>
          <dd className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink">
              {revealed ? apiKey.secretKey : mask(apiKey.secretKey)}
            </code>
            <button
              type="button"
              onClick={() => setRevealed((value) => !value)}
              aria-label={revealed ? 'Esconder chave secreta' : 'Mostrar chave secreta'}
              aria-pressed={revealed}
              className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
            <CopyButton value={apiKey.secretKey} ariaLabel="Copiar chave secreta" className="size-7" />
          </dd>
        </div>
        <div>
          <dt className="label-mono text-muted-foreground">Chave publicável</dt>
          <dd className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-2">
            <code className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">
              {apiKey.publishableKey}
            </code>
            <CopyButton
              value={apiKey.publishableKey}
              ariaLabel="Copiar chave publicável"
              className="size-7"
            />
          </dd>
        </div>
      </dl>

      {active ? (
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            A chave secreta autentica chamadas do teu servidor. Nunca a exponhas no browser.
          </p>
          {canRevoke ? (
            <Button
              type="button"
              variant="ghost"
              onClick={revoke}
              disabled={busy}
              className="h-8 shrink-0 gap-1.5 rounded-lg text-xs text-destructive hover:bg-destructive/10"
            >
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldOff className="size-3.5" />}
              Desativar
            </Button>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

export function CreateApiKeyForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [pending, setPending] = useState(false)
  const [, startTransition] = useTransition()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPending(true)
    try {
      const result = await createApiKeyAction({ name })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Nova chave criada')
      setName('')
      startTransition(() => router.refresh())
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
      <label htmlFor="key-name" className="sr-only">
        Nome da nova chave
      </label>
      <Input
        id="key-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="Ex.: Loja online"
        maxLength={60}
        required
        disabled={pending}
        className="h-10 flex-1 rounded-lg bg-background px-3 text-base md:text-base"
      />
      <Button type="submit" disabled={pending} className="h-10 gap-1.5 rounded-lg px-4 text-sm">
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
        Criar chave
      </Button>
    </form>
  )
}
