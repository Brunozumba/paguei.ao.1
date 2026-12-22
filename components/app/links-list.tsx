'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowUpRight, Link2 } from 'lucide-react'
import { toast } from 'sonner'
import { cancelLinkAction } from '@/app/actions/paguei'
import { CopyButton } from '@/components/app/copy-button'
import { LinkStatusBadge } from '@/components/app/link-status-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatDateTime, formatKz } from '@/lib/paguei/format'
import type { LinkSummary } from '@/lib/paguei/types'
import { cn } from '@/lib/utils'

export function LinksList({ links }: { links: LinkSummary[] }) {
  const router = useRouter()
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  async function handleCancel(link: LinkSummary) {
    const confirmed = window.confirm(
      `Cancelar o link «${link.title}»? Quem o abrir já não vai conseguir pagar.`,
    )
    if (!confirmed) return

    setCancellingId(link.id)
    try {
      const result = await cancelLinkAction({ id: link.id })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success('Link cancelado.')
      router.refresh()
    } catch {
      toast.error('Não foi possível cancelar o link agora. Tenta novamente.')
    } finally {
      setCancellingId(null)
    }
  }

  return (
    <section className="rounded-[1.7rem] border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold tracking-[-0.025em] text-ink">
          Os teus links
        </h2>
        <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-muted px-2.5 py-1 text-xs font-semibold text-muted-foreground">
          {links.length}
        </span>
      </div>

      {links.length === 0 ? (
        <div className="mt-5 flex flex-col items-start rounded-2xl border border-dashed border-border bg-background/60 p-6">
          <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-accent text-ink">
            <Link2 className="size-5" />
          </span>
          <p className="mt-4 font-display text-lg font-bold tracking-[-0.02em] text-ink">
            Ainda não criaste nenhum link.
          </p>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
            Usa o formulário para criar o primeiro. Podes definir um valor fixo
            ou deixar em aberto para quem paga escolher.
          </p>
        </div>
      ) : (
        <ul className="mt-5 flex flex-col gap-3">
          {links.map((link) => {
            const isActive = link.status === 'active'
            const isCancelling = cancellingId === link.id
            return (
              <li
                key={link.id}
                className={cn(
                  'rounded-2xl border p-4 sm:p-5',
                  isActive
                    ? 'border-border bg-background/50'
                    : 'border-border/70 bg-muted/25',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg leading-tight font-bold tracking-[-0.02em] break-words text-ink">
                        {link.title}
                      </h3>
                      <LinkStatusBadge status={link.status} />
                    </div>
                    {link.description ? (
                      <p className="mt-1.5 text-sm leading-relaxed text-pretty text-muted-foreground">
                        {link.description}
                      </p>
                    ) : null}
                  </div>
                  <p className="shrink-0 font-display text-lg leading-tight font-extrabold tracking-[-0.03em] whitespace-nowrap text-ink sm:text-xl">
                    {link.amountCents != null ? formatKz(link.amountCents) : 'Valor livre'}
                  </p>
                </div>

                {link.status === 'paid' ? (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ink px-3.5 py-2.5 text-xs text-surface">
                    <span>
                      Pago por{' '}
                      <strong className="font-semibold">{link.paidByName ?? 'um cliente'}</strong>
                      {link.paidAt ? ` · ${formatDateTime(link.paidAt)}` : ''}
                    </span>
                    <span className="font-display text-sm font-bold">
                      {link.paidAmountCents != null ? formatKz(link.paidAmountCents) : ''}
                    </span>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-col gap-3 border-t border-dashed border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <span className="truncate font-mono text-[0.7rem] text-muted-foreground">
                    {link.path} · {formatDateTime(link.createdAt)}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {isActive ? (
                      <CopyButton
                        absolutePath={link.path}
                        label="Copiar link"
                        copiedLabel="Copiado"
                        variant="default"
                        size="sm"
                        className="h-9 rounded-full px-3.5 text-xs font-semibold"
                        toastMessage="Link copiado."
                      />
                    ) : null}
                    <Link
                      href={link.path}
                      target="_blank"
                      rel="noreferrer"
                      className={cn(
                        buttonVariants({ variant: 'outline', size: 'sm' }),
                        'h-9 rounded-full px-3.5 text-xs font-semibold',
                      )}
                    >
                      Abrir
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                    {isActive ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleCancel(link)}
                        disabled={isCancelling}
                        className="h-9 rounded-full px-3.5 text-xs font-semibold text-muted-foreground hover:text-destructive"
                      >
                        {isCancelling ? 'A cancelar...' : 'Cancelar'}
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
