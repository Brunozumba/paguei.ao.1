'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, LogOut } from 'lucide-react'
import { signOut } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

export function LogoutButton({
  compact = false,
  className,
}: {
  compact?: boolean
  className?: string
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handleLogout() {
    setPending(true)
    try {
      await signOut()
      router.push('/')
      router.refresh()
    } finally {
      setPending(false)
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={pending}
      aria-label="Sair da conta"
      title="Sair"
      className={cn(
        'inline-flex items-center gap-2 rounded-lg text-sm transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        compact ? 'size-8 justify-center' : 'h-9 border border-border px-3 text-ink hover:bg-background',
        className,
      )}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
      {compact ? null : 'Sair'}
    </button>
  )
}
