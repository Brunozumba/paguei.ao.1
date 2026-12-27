import { CalendarDays } from 'lucide-react'
import { formatKz } from '@/lib/paguei/format'

export function MonthSummary({
  receivedCents,
  grossCents,
  momenuFeeCents,
  pagueiFeeCents,
  count,
}: {
  receivedCents: number
  grossCents: number
  momenuFeeCents: number
  pagueiFeeCents: number
  count: number
}) {
  const totalFeesCents = momenuFeeCents + pagueiFeeCents
  const netShare = grossCents > 0 ? Math.round((receivedCents / grossCents) * 100) : 0
  const feeShare = grossCents > 0 ? 100 - netShare : 0
  const averageCents = count > 0 ? Math.round(grossCents / count) : 0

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
            Para ti
          </p>
          <p className="mt-1.5 font-display text-lg leading-none font-extrabold tracking-[-0.03em] break-words text-ink">
            {formatKz(receivedCents)}
          </p>
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span aria-hidden="true" className="size-2 rounded-full bg-brand" />
            Taxas
          </p>
          <p className="mt-1.5 font-display text-lg leading-none font-extrabold tracking-[-0.03em] break-words text-ink">
            − {formatKz(totalFeesCents)}
          </p>
        </div>
      </div>

      <div className="mt-6" aria-hidden="true">
        <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
          <div className="h-full bg-gold" style={{ width: `${netShare}%` }} />
          <div className="h-full bg-brand" style={{ width: `${feeShare}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between text-[0.68rem] text-muted-foreground">
          <span>{netShare}% para ti</span>
          <span>{feeShare}% taxas</span>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-dashed border-border pt-4 text-xs">
        <div>
          <dt className="text-muted-foreground">Pagamentos</dt>
          <dd className="mt-0.5 font-display text-base font-extrabold text-ink">{count}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Ticket médio</dt>
          <dd className="mt-0.5 font-display text-base font-extrabold text-ink">
            {count > 0 ? formatKz(averageCents) : '—'}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">MoMenu (2%)</dt>
          <dd className="mt-0.5 font-semibold text-ink">{formatKz(momenuFeeCents)}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Paguei (2%)</dt>
          <dd className="mt-0.5 font-semibold text-ink">{formatKz(pagueiFeeCents)}</dd>
        </div>
      </dl>

      <p className="mt-auto border-t border-dashed border-border pt-5 text-xs leading-relaxed text-muted-foreground">
        {count === 0
          ? 'Ainda sem pagamentos este mês. Cria um link e partilha para começares a receber.'
          : 'Cada pagamento é dividido no momento: 2% MoMenu, 2% Paguei e o resto para o teu IBAN.'}
      </p>
    </section>
  )
}
