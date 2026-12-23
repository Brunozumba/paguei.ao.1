'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CircleAlert, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { updateMerchantAction } from '@/app/actions/merchant'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function AccountSettingsForm({
  defaultValue,
}: {
  defaultValue: { name: string; phone: string; website: string }
}) {
  const router = useRouter()
  const [name, setName] = useState(defaultValue.name)
  const [phone, setPhone] = useState(defaultValue.phone)
  const [website, setWebsite] = useState(defaultValue.website)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)
    try {
      const result = await updateMerchantAction({ name, phone, website })
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success('Dados atualizados')
      router.refresh()
    } catch {
      setError('Não foi possível guardar as alterações agora.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {error ? (
        <Alert variant="destructive" className="border-destructive/30 bg-destructive/5">
          <CircleAlert className="size-4" />
          <AlertTitle>Não foi possível guardar</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="account-name">Nome do negócio</Label>
        <Input
          id="account-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={80}
          required
          disabled={pending}
          className="h-11 rounded-lg bg-background px-3 text-base md:text-base"
        />
        <p className="text-xs text-muted-foreground">Aparece no checkout dos teus clientes.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="account-phone">Telefone de suporte</Label>
          <Input
            id="account-phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="923 456 789"
            maxLength={24}
            disabled={pending}
            className="h-11 rounded-lg bg-background px-3 text-base md:text-base"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="account-website">Website</Label>
          <Input
            id="account-website"
            type="url"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            placeholder="https://omeunegocio.ao"
            maxLength={160}
            disabled={pending}
            className="h-11 rounded-lg bg-background px-3 text-base md:text-base"
          />
        </div>
      </div>

      <div className="flex justify-end border-t border-border pt-4">
        <Button type="submit" disabled={pending} className="h-11 rounded-lg px-5 text-sm font-semibold">
          {pending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              A guardar...
            </>
          ) : (
            'Guardar alterações'
          )}
        </Button>
      </div>
    </form>
  )
}
