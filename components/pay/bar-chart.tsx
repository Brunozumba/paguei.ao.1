import { cn } from '@/lib/utils'

export type BarDatum = {
  label: string
  value: number
  secondary?: number
}

export function BarChart({
  data,
  tone = 'money',
  formatValue,
  formatSecondary,
  emptyLabel = 'Sem dados ainda',
}: {
  data: BarDatum[]
  tone?: 'money' | 'ink'
  formatValue?: (value: number) => string
  formatSecondary?: (value: number) => string
  emptyLabel?: string
}) {
  const max = Math.max(...data.map((point) => point.value), 0)
  const hasData = max > 0

  if (!hasData) {
    return (
      <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-border bg-background/60">
        <p className="text-sm text-muted-foreground">{emptyLabel}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex h-36 items-end gap-1.5 sm:gap-2">
        {data.map((point, index) => {
          const height = max > 0 ? Math.max(3, Math.round((point.value / max) * 100)) : 3
          return (
            <div
              key={`${point.label}-${index}`}
              className="group flex h-full flex-1 flex-col justify-end gap-1"
            >
              <div
                className={cn(
                  'relative w-full rounded-t-sm transition-opacity group-hover:opacity-80',
                  tone === 'money' ? 'bg-money' : 'bg-ink',
                  point.value === 0 && 'bg-border',
                )}
                style={{ height: `${point.value === 0 ? 3 : height}%` }}
              >
                <span className="sr-only">
                  {point.label}: {formatValue ? formatValue(point.value) : point.value}
                  {point.secondary != null && formatSecondary
                    ? `, ${formatSecondary(point.secondary)}`
                    : ''}
                </span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="mt-2 flex gap-1.5 sm:gap-2">
        {data.map((point, index) => (
          <span
            key={`${point.label}-label-${index}`}
            className={cn(
              'flex-1 text-center font-mono text-[0.58rem] text-muted-foreground',
              index % 2 === 1 && 'hidden sm:block',
            )}
          >
            {point.label}
          </span>
        ))}
      </div>
    </div>
  )
}
