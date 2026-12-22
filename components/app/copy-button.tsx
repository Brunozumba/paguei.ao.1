'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button, type buttonVariants } from '@/components/ui/button'
import type { VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

type CopyButtonProps = {
  value?: string
  absolutePath?: string
  label?: string
  copiedLabel?: string
  ariaLabel?: string
  iconOnly?: boolean
  variant?: VariantProps<typeof buttonVariants>['variant']
  size?: VariantProps<typeof buttonVariants>['size']
  className?: string
  toastMessage?: string
  quiet?: boolean
}

async function writeToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to the legacy path when clipboard permissions are blocked.
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}

export function CopyButton({
  value,
  absolutePath,
  label = 'Copiar',
  copiedLabel = 'Copiado',
  ariaLabel,
  iconOnly = false,
  variant = 'outline',
  size = 'sm',
  className,
  toastMessage,
  quiet = false,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  async function handleCopy() {
    const text = absolutePath ? `${window.location.origin}${absolutePath}` : (value ?? '')
    const ok = await writeToClipboard(text)
    if (!ok) {
      toast.error('Não foi possível copiar. Seleciona e copia manualmente.')
      return
    }

    setCopied(true)
    if (!quiet) toast.success(toastMessage ?? 'Copiado para a área de transferência.')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopied(false), 1800)
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      onClick={handleCopy}
      className={cn('gap-1.5', className)}
      aria-label={iconOnly ? (ariaLabel ?? label) : undefined}
      title={iconOnly ? (ariaLabel ?? label) : undefined}
    >
      {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
      {iconOnly ? null : <span>{copied ? copiedLabel : label}</span>}
    </Button>
  )
}
