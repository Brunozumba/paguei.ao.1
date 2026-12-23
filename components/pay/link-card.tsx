'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import {
  Archive,
  Code2,
  ExternalLink,
  Loader2,
  RotateCcw,
} from 'lucide-react'
import { toast } from 'sonner'
import { setLinkStatusAction } from '@/app/actions/merchant'
import { CopyButton } from '@/components/pay/copy-button'
import { Button } from '@/components/ui/button'
import { formatDateTime, formatKz } from '@/lib/pay/format'

export type LinkCardData = {
  id: string
  slug: string
  title: string
  description: string | null
  amountCents: number | null
  status: string
  createdAt: string
  paidCount: number
  paidTotalCents: number
  pendingCount: number
}

export function LinkCard({ link, baseUrl }: { link: LinkCardData; baseUrl: string }) {
  const router = useRouter()
  const [showEmbed, setShowEmbed] = useState(false)
  const [pending, startTransition] = useTransition()
  const [busy, setBusy] = useState(false)

  const url = `${baseUrl}/pagar/${link.slug}`
  const embedCode = `<iframe
  src="${url}?embed=1"
  title="${link.title.replace(/"/g, '&quot;')}"
  style="width:100%;max-width:480px;height:680px;border:0;border-radius:16px"
  loading="lazy"
></iframe>`
  const active = link.status === 'active'

  async function toggleStatus() {
    setBusy(true)
    try {
      const result = await setLinkStatusAction({
        id: link.id,
        status: active ? 'archived' : 'active',
      })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(active ? 'Cobrança arquivada' : 'Cobrança reativada')
      startTransition(() => router.refresh())
    } finally {
      setBusy(false)
    }
  }

  return (
    <article className="rounded-xl border border-border bg-surface p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold tracking-[-0.02em] text-ink">{link.title}</h3>
            <span
              className={
                active
                  ? 'rounded-full bg-money-soft px-2 py-0.5 font-mono text-[0.62rem] tracking-wide text-money uppercase'
                  : 'rounded-full bg-muted px-2 py-0.5 font-mono text-[0.62rem] tracking-wide text-muted-foreground uppercase'
              }
            >
              {active ? 'Ativa' : 'Arquivada'}
            </span>
          </div>
          {link.description ? (
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted-foreground">
              {link.description}
            </p>
          ) : null}
        </div>
        <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-ink">
          {link.amountCents != null ? formatKz(link.amountCents) : 'Valor livre'}
        </p>
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3 border-y border-border py-3">
        <div>
          <dt className="label-mono text-muted-foreground">Pagos</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">{link.paidCount}</dd>
        </div>
        <div>
          <dt className="label-mono text-muted-foreground">Recebido</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
            {formatKz(link.paidTotalCents)}
          </dd>
        </div>
        <div>
          <dt className="label-mono text-muted-foreground">Pendentes</dt>
          <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">{link.pendingCount}</dd>
        </div>
      </dl>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 truncate rounded-lg border border-border bg-background/70 px-3 py-2 font-mono text-xs text-ink">
          {url}
        </code>
        <CopyButton value={url} label="Copiar link" variant="outline" className="h-9" />
        <a
          href={`/pagar/${link.slug}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-background focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          Abrir
          <ExternalLink className="size-3.5" />
        </a>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => setShowEmbed((visible) => !visible)}
          aria-expanded={showEmbed}
          className="h-9 gap-1.5 rounded-lg text-xs"
        >
          <Code2 className="size-3.5" />
          {showEmbed ? 'Esconder iframe' : 'Embutir no site'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={toggleStatus}
          disabled={busy || pending}
          className="h-9 gap-1.5 rounded-lg text-xs text-muted-foreground hover:text-ink"
        >
          {busy || pending ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : active ? (
            <Archive className="size-3.5" />
          ) : (
            <RotateCcw className="size-3.5" />
          )}
          {active ? 'Arquivar' : 'Reativar'}
        </Button>
        <span className="ml-auto font-mono text-[0.65rem] text-muted-foreground">
          {formatDateTime(link.createdAt)}
        </span>
      </div>

      {showEmbed ? (
        <div className="mt-3 rounded-lg border border-ink bg-ink p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[0.65rem] tracking-wide text-paper/55 uppercase">
              Checkout embutido
            </span>
            <CopyButton
              value={embedCode}
              label="Copiar iframe"
              className="size-7 text-paper/55 hover:border-paper/20 hover:bg-paper/10 hover:text-paper"
            />
          </div>
          <pre className="mt-2 overflow-x-auto font-mono text-[0.72rem] leading-relaxed text-paper">
            <code>{embedCode}</code>
          </pre>
        </div>
      ) : null}
    </article>
  )
}
