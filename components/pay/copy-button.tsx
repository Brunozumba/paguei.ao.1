'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

export function CopyButton({
  value,
  label = 'Copiar',
  ariaLabel,
  className,
  variant = 'ghost',
}: {
  value: string
  label?: string
  ariaLabel?: string
  className?: string
  variant?: 'ghost' | 'outline' | 'solid'
}) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      toast.success('Copiado para a área de transferência')
      setTimeout(() => setCopied(false), 1800)
    } catch {
      toast.error('Não foi possível copiar. Seleciona e copia manualmente.')
    }
  }

  const Icon = copied ? Check : Copy

  if (variant === 'ghost') {
    return (
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel ?? label}
        title={label}
        className={cn(
          'inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-background hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
          className,
        )}
      >
        <Icon className="size-4" />
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={ariaLabel ?? label}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        variant === 'outline'
          ? 'border-border bg-surface text-ink hover:bg-background'
          : 'border-transparent bg-ink text-paper hover:bg-ink/85',
        className,
      )}
    >
      <Icon className="size-3.5" />
      {copied ? 'Copiado' : label}
    </button>
  )
}
