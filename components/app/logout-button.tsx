'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { signOut } from '@/lib/auth-client'
import { cn } from '@/lib/utils'

export function LogoutButton({
  compact = false,
  className,
  label = 'Sair da conta',
}: {
  compact?: boolean
  className?: string
  label?: string
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handleSignOut() {
    setPending(true)
    try {
      const result = await signOut()
      if (result?.error) {
        toast.error('Não foi possível terminar a sessão. Tenta novamente.')
        return
      }
      router.push('/')
      router.refresh()
    } catch {
      toast.error('Não foi possível terminar a sessão. Tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Button
      type="button"
      variant={compact ? 'ghost' : 'outline'}
      size={compact ? 'icon' : 'default'}
      onClick={handleSignOut}
      disabled={pending}
      aria-label={compact ? 'Sair da conta' : undefined}
      title={compact ? 'Sair da conta' : undefined}
      className={cn(
        compact ? 'size-9 rounded-xl' : 'h-11 rounded-xl px-4 font-semibold',
        className,
      )}
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
      {compact ? null : <span>{label}</span>}
    </Button>
  )
}
