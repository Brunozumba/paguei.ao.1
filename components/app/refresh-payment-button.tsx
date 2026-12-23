'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { refreshPaymentAction } from '@/app/actions/merchant'
import { Button } from '@/components/ui/button'

export function RefreshPaymentButton({ paymentId }: { paymentId: string }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [loading, setLoading] = useState(false)

  async function handleClick() {
    setLoading(true)
    try {
      const result = await refreshPaymentAction({ paymentId })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      if (result.data.status === 'paid') toast.success('Pagamento confirmado')
      else if (result.data.status === 'failed') toast.error('Pagamento falhado')
      else toast.info('Ainda pendente. O cliente precisa de autorizar.')
      startTransition(() => router.refresh())
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleClick}
      disabled={loading || pending}
      className="h-10 gap-2 rounded-lg"
    >
      <RefreshCw className={loading || pending ? 'size-4 animate-spin' : 'size-4'} />
      Verificar estado
    </Button>
  )
}
