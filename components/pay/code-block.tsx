import { CopyButton } from '@/components/pay/copy-button'
import { cn } from '@/lib/utils'

export function CodeBlock({
  code,
  title,
  language = 'bash',
  className,
  tone = 'dark',
}: {
  code: string
  title?: string
  language?: string
  className?: string
  tone?: 'dark' | 'light'
}) {
  const dark = tone === 'dark'
  return (
    <div
      className={cn(
        'min-w-0 overflow-hidden rounded-xl border',
        dark ? 'border-ink/80 bg-ink text-paper' : 'border-border bg-surface text-ink',
        className,
      )}
    >
      <div
        className={cn(
          'flex items-center justify-between gap-3 border-b px-4 py-2',
          dark ? 'border-paper/10' : 'border-border',
        )}
      >
        <span
          className={cn(
            'font-mono text-[0.68rem] tracking-wide',
            dark ? 'text-paper/55' : 'text-muted-foreground',
          )}
        >
          {title ?? language}
        </span>
        <CopyButton
          value={code}
          label="Copiar código"
          className={dark ? 'size-7 text-paper/55 hover:border-paper/20 hover:bg-paper/10 hover:text-paper' : ''}
        />
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[0.78rem] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  )
}
