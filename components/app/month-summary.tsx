import { CalendarDays } from 'lucide-react'
import { formatKz } from '@/lib/paguei/format'

export function MonthSummary({
  inCents,
  outCents,
  count,
}: {
  inCents: number
  outCents: number
  count: number
}) {
  const max = Math.max(inCents, outCents, 1)
  const inWidth = inCents > 0 ? Math.max(6, Math.round((inCents / max) * 100)) : 0
  const outWidth = outCents > 0 ? Math.max(6, Math.round((outCents / max) * 100)) : 0

  return (
    <section className="flex h-full flex-col rounded-[1.9rem] border border-border bg-surface p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
          Este mês
        </p>
        <span className="inline-flex size-9 items-center justify-center rounded-xl bg-accent text-ink">
          <CalendarDays className="size-[18px]" />
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-gold" />
            Entrou
          </p>
          <p className="mt-1.5 font-display text-xl leading-none font-extrabold tracking-[-0.03em] break-words text-ink sm:text-2xl">
            + {formatKz(inCents)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-brand" />
            Saiu
          </p>
          <p className="mt-1.5 font-display text-xl leading-none font-extrabold tracking-[-0.03em] break-words text-ink sm:text-2xl">
            − {formatKz(outCents)}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-2.5" aria-hidden="true">
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-gold" style={{ width: `${inWidth}%` }} />
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-brand" style={{ width: `${outWidth}%` }} />
        </div>
      </div>

      <p className="mt-auto border-t border-dashed border-border pt-5 text-xs leading-relaxed text-muted-foreground">
        {count === 0
          ? 'Ainda sem movimentos este mês. Faz a tua primeira transferência ou cria um link.'
          : `${count} ${count === 1 ? 'movimento registado' : 'movimentos registados'} este mês. O extrato completo está em Atividade.`}
      </p>
    </section>
  )
}
