'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Power,
  Send,
  Trash2,
  Webhook,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  createWebhookEndpointAction,
  deleteWebhookEndpointAction,
  testWebhookEndpointAction,
  toggleWebhookEndpointAction,
} from '@/app/actions/merchant'
import { CopyButton } from '@/components/pay/copy-button'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { WEBHOOK_EVENTS } from '@/lib/pay/constants'
import { formatDateTime } from '@/lib/pay/format'
import { cn } from '@/lib/utils'

export type WebhookEndpointView = {
  id: string
  url: string
  description: string | null
  secret: string
  events: string[]
  status: string
  createdAt: string
}

const EVENT_HINTS: Record<string, string> = {
  'payment.created': 'Pagamento criado',
  'payment.confirmed': 'Pagamento confirmado',
  'payment.failed': 'Pagamento falhado',
}

export function CreateWebhookForm() {
  const router = useRouter()
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [events, setEvents] = useState<string[]>([...WEBHOOK_EVENTS])
  const [pending, setPending] = useState(false)
  const [, startTransition] = useTransition()

  function toggleEvent(event: string) {
    setEvents((current) =>
      current.includes(event) ? current.filter((value) => value !== event) : [...current, event],
    )
  }

  async function handleSubmit(submitEvent: React.FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault()
    if (events.length === 0) {
      toast.error('Escolhe pelo menos um evento.')
      return
    }
    setPending(true)
    try {
      const result = await createWebhookEndpointAction({ url, description, events })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Endpoint criado. Guarda o segredo para validar assinaturas.')
      setUrl('')
      setDescription('')
      setEvents([...WEBHOOK_EVENTS])
      startTransition(() => router.refresh())
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="webhook-url">URL do endpoint</Label>
        <Input
          id="webhook-url"
          type="url"
          inputMode="url"
          placeholder="https://api.omeunegocio.ao/webhooks/paguei"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          required
          disabled={pending}
          className="h-11 rounded-lg bg-background px-3 font-mono text-sm md:text-sm"
        />
        <p className="text-xs text-muted-foreground">
          Tem de ser https:// e um endereço público. Não seguimos redirecionamentos.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="webhook-description">Descrição (opcional)</Label>
        <Input
          id="webhook-description"
          placeholder="Ex.: Servidor de produção"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={120}
          disabled={pending}
          className="h-11 rounded-lg bg-background px-3 text-base md:text-base"
        />
      </div>

      <fieldset>
        <legend className="label-mono text-muted-foreground">Eventos</legend>
        <div className="mt-2 flex flex-col gap-2">
          {WEBHOOK_EVENTS.map((event) => {
            const checked = events.includes(event)
            return (
              <label
                key={event}
                className={cn(
                  'flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-sm transition-colors',
                  checked ? 'border-ink bg-background' : 'border-border bg-surface',
                )}
              >
                <span>
                  <span className="block font-mono text-xs text-ink">{event}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {EVENT_HINTS[event]}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleEvent(event)}
                  className="size-4 accent-[var(--brand)]"
                />
              </label>
            )
          })}
        </div>
      </fieldset>

      <Button type="submit" disabled={pending} className="h-11 rounded-lg text-sm font-semibold">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            A guardar...
          </>
        ) : (
          <>
            <Plus className="size-4" />
            Adicionar endpoint
          </>
        )}
      </Button>
    </form>
  )
}

export function WebhookEndpointCard({ endpoint }: { endpoint: WebhookEndpointView }) {
  const router = useRouter()
  const [revealed, setRevealed] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [, startTransition] = useTransition()
  const active = endpoint.status === 'active'

  async function runTest() {
    setBusy('test')
    try {
      const result = await testWebhookEndpointAction({ id: endpoint.id })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      if (result.data.success) {
        toast.success(`Evento de teste entregue (HTTP ${result.data.statusCode})`)
      } else {
        toast.error(
          `Falhou depois de ${result.data.attempts} tentativas${result.data.statusCode ? ` (HTTP ${result.data.statusCode})` : ''}`,
        )
      }
      startTransition(() => router.refresh())
    } finally {
      setBusy(null)
    }
  }

  async function toggle() {
    setBusy('toggle')
    try {
      const result = await toggleWebhookEndpointAction({
        id: endpoint.id,
        status: active ? 'disabled' : 'active',
      })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(active ? 'Endpoint desativado' : 'Endpoint ativado')
      startTransition(() => router.refresh())
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    if (!window.confirm('Remover este endpoint? As entregas futuras deixam de ser enviadas.')) return
    setBusy('delete')
    try {
      const result = await deleteWebhookEndpointAction({ id: endpoint.id })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Endpoint removido')
      startTransition(() => router.refresh())
    } finally {
      setBusy(null)
    }
  }

  return (
    <article
      className={cn(
        'rounded-xl border bg-surface p-5',
        active ? 'border-border' : 'border-dashed border-border opacity-80',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-ink text-paper">
            <Webhook className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-mono text-xs text-ink">{endpoint.url}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {endpoint.description ? `${endpoint.description} · ` : ''}
              criado em {formatDateTime(endpoint.createdAt)}
            </p>
          </div>
        </div>
        <span
          className={cn(
            'shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[0.62rem] tracking-wide uppercase',
            active ? 'bg-money-soft text-money' : 'bg-muted text-muted-foreground',
          )}
        >
          {active ? 'Ativo' : 'Desativado'}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {endpoint.events.map((event) => (
          <span
            key={event}
            className="rounded-md border border-border bg-background/60 px-2 py-0.5 font-mono text-[0.65rem] text-muted-foreground"
          >
            {event}
          </span>
        ))}
      </div>

      <div className="mt-4">
        <p className="label-mono text-muted-foreground">Segredo de assinatura</p>
        <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-2">
          <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink">
            {revealed ? endpoint.secret : `${endpoint.secret.slice(0, 10)}••••••••••••`}
          </code>
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={revealed ? 'Esconder segredo' : 'Mostrar segredo'}
            aria-pressed={revealed}
            className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-surface hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {revealed ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
          <CopyButton value={endpoint.secret} ariaLabel="Copiar segredo" className="size-7" />
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={runTest}
          disabled={busy !== null || !active}
          className="h-9 gap-1.5 rounded-lg text-xs"
        >
          {busy === 'test' ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
          Enviar teste
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={toggle}
          disabled={busy !== null}
          className="h-9 gap-1.5 rounded-lg text-xs text-muted-foreground hover:text-ink"
        >
          {busy === 'toggle' ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Power className="size-3.5" />
          )}
          {active ? 'Desativar' : 'Ativar'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={remove}
          disabled={busy !== null}
          className="ml-auto h-9 gap-1.5 rounded-lg text-xs text-destructive hover:bg-destructive/10"
        >
          {busy === 'delete' ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Trash2 className="size-3.5" />
          )}
          Remover
        </Button>
      </div>
    </article>
  )
}
