'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CircleAlert, Loader2, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { createPaymentLinkAction } from '@/app/actions/merchant'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function CreateLinkForm() {
  const router = useRouter()
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      const result = await createPaymentLinkAction({ title, description, amount })
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success('Cobrança criada')
      setTitle('')
      setDescription('')
      setAmount('')
      router.refresh()
    } catch {
      setError('Não foi possível criar a cobrança agora. Tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {error ? (
        <Alert variant="destructive" className="border-destructive/30 bg-destructive/5">
          <CircleAlert className="size-4" />
          <AlertTitle>Não foi possível criar a cobrança</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="link-title">Título</Label>
        <Input
          id="link-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Ex.: Sessão de fotografia"
          maxLength={80}
          required
          disabled={pending}
          className="h-11 rounded-lg bg-background px-3 text-base md:text-base"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="link-description">Descrição (opcional)</Label>
        <Textarea
          id="link-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Detalhes que o cliente vê no checkout."
          maxLength={280}
          rows={3}
          disabled={pending}
          className="rounded-lg bg-background px-3 text-base md:text-base"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="link-amount">Valor em Kz (opcional)</Label>
        <Input
          id="link-amount"
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
          placeholder="Deixa em branco para valor livre"
          inputMode="decimal"
          disabled={pending}
          className="h-11 rounded-lg bg-background px-3 text-base md:text-base"
        />
      </div>

      <Button type="submit" disabled={pending} className="h-11 rounded-lg text-sm font-semibold">
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" />
            A criar...
          </>
        ) : (
          <>
            <Plus className="size-4" />
            Criar cobrança
          </>
        )}
      </Button>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Cria um link de checkout e um snippet de iframe. Podes receber várias vezes com a mesma
        cobrança.
      </p>
    </form>
  )
}
