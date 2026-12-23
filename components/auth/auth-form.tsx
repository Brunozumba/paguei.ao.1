'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CircleAlert, Eye, EyeOff, Loader2 } from 'lucide-react'
import { signIn, signUp } from '@/lib/auth-client'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type AuthFormProps = {
  mode: 'sign-in' | 'sign-up'
  next?: string
}

export function AuthForm({ mode, next = '/app' }: AuthFormProps) {
  const router = useRouter()
  const isSignUp = mode === 'sign-up'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const switchHref = `${isSignUp ? '/entrar' : '/criar-conta'}${
    next && next !== '/app' ? `?next=${encodeURIComponent(next)}` : ''
  }`

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const cleanName = name.trim()
    const cleanEmail = email.trim().toLowerCase()

    if (isSignUp && cleanName.length < 2) {
      setError('Escreve o teu nome para criarmos a conta.')
      return
    }
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Escreve um email válido, por exemplo nome@email.com.')
      return
    }
    if (password.length < 8) {
      setError('A palavra-passe precisa de pelo menos 8 caracteres.')
      return
    }

    setPending(true)
    try {
      const result = isSignUp
        ? await signUp.email({ name: cleanName, email: cleanEmail, password })
        : await signIn.email({ email: cleanEmail, password })

      if (result.error) {
        setError(
          isSignUp
            ? 'Não foi possível criar a conta. Se já tiveres conta, tenta entrar.'
            : 'Email ou palavra-passe incorretos.',
        )
        return
      }

      router.push(next)
      router.refresh()
    } catch {
      setError('Não foi possível concluir agora. Verifica a ligação e tenta novamente.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="reveal w-full">
      <p className="label-mono text-brand">{isSignUp ? 'Criar conta' : 'Entrar'}</p>
      <h1 className="mt-3 font-display text-4xl leading-[1.0] font-extrabold tracking-[-0.045em] text-balance text-ink sm:text-[2.75rem]">
        {isSignUp ? (
          <>
            Cria a tua conta em <span className="text-brand">2 minutos.</span>
          </>
        ) : (
          'Bem-vindo de volta.'
        )}
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground sm:text-base">
        {isSignUp
          ? 'Sem empresa e sem burocracia. A tua chave de API é gerada automaticamente para receberes por Multicaixa Express ou referência bancária.'
          : 'Entra para veres pagamentos, cobranças, chaves de API, webhooks e o consumo da tua integração.'}
      </p>

      <form onSubmit={handleSubmit} className="panel mt-8 p-5 sm:p-6" noValidate>
        <FieldGroup className="gap-5">
          {error ? (
            <Alert
              variant="destructive"
              className="border-destructive/30 bg-destructive/5 text-destructive"
            >
              <CircleAlert className="size-4" />
              <AlertTitle>Não foi possível continuar</AlertTitle>
              <AlertDescription className="text-destructive/90">{error}</AlertDescription>
            </Alert>
          ) : null}

          {isSignUp ? (
            <Field>
              <FieldLabel htmlFor="name">Nome</FieldLabel>
              <Input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Ex.: Ana Manuel"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                required
                disabled={pending}
                className="h-12 px-3.5 text-base md:text-base"
              />
            </Field>
          ) : null}

          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete={isSignUp ? 'email' : 'username'}
              autoCapitalize="none"
              spellCheck={false}
              placeholder="nome@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              maxLength={160}
              required
              disabled={pending}
              className="h-12 px-3.5 text-base md:text-base"
            />
          </Field>

          <Field>
            <div className="flex items-center justify-between gap-3">
              <FieldLabel htmlFor="password">Palavra-passe</FieldLabel>
              {isSignUp ? (
                <span className="text-xs text-muted-foreground">Mínimo 8 caracteres</span>
              ) : null}
            </div>
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={isSignUp ? 'new-password' : 'current-password'}
                placeholder={isSignUp ? 'Cria uma palavra-passe forte' : 'A tua palavra-passe'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={8}
                maxLength={128}
                required
                disabled={pending}
                className="h-12 pr-12 pl-3.5 text-base md:text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Esconder palavra-passe' : 'Mostrar palavra-passe'}
                aria-pressed={showPassword}
                className="absolute top-1/2 right-2 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {isSignUp ? (
              <FieldDescription>Guarda-a num sítio seguro.</FieldDescription>
            ) : null}
          </Field>

          <Button
            type="submit"
            disabled={pending}
            className="h-13 w-full text-base font-bold"
          >
            {pending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {isSignUp ? 'A criar conta...' : 'A entrar...'}
              </>
            ) : isSignUp ? (
              'Criar conta e gerar chave'
            ) : (
              'Entrar na minha conta'
            )}
          </Button>
        </FieldGroup>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {isSignUp ? 'Já tens conta?' : 'Ainda não tens conta?'}{' '}
        <Link
          href={switchHref}
          className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 transition-colors hover:text-brand"
        >
          {isSignUp ? 'Entrar' : 'Criar conta'}
        </Link>
      </p>
    </div>
  )
}
