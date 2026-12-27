import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, Check, CircleSlash, Clock } from 'lucide-react'
import { MomenuPaymentForm } from '@/components/app/momenu-payment-form'
import { InitialsAvatar } from '@/components/brand/avatar'
import { Logo } from '@/components/brand/logo'
import { buttonVariants } from '@/components/ui/button'
import { getOptionalSession } from '@/lib/paguei/account'
import {
  formatDateTime,
  formatDateLong,
  formatKz,
} from '@/lib/paguei/format'
import { getPublicLink } from '@/lib/paguei/queries'
import { cn } from '@/lib/utils'

type PageProps = {
  params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params
  const view = await getPublicLink(slug).catch(() => null)
  if (!view) {
    return {
      title: 'Link não encontrado',
      robots: { index: false, follow: false },
    }
  }

  return {
    title: `Pagar ${view.link.title}`,
    description:
      view.link.description ??
      `Paga ${view.link.title} a ${view.owner.name} com o Paguei.`,
    robots: { index: false, follow: false },
  }
}

const statusStyles = {
  active: { label: 'Em aberto', pill: 'bg-gold/30 text-ink', dot: 'bg-brand' },
  paid: { label: 'Pago', pill: 'bg-ink text-surface', dot: 'bg-gold' },
  cancelled: { label: 'Cancelado', pill: 'bg-muted text-muted-foreground', dot: 'bg-muted-foreground/60' },
} as const

const nextSteps = [
  'Pagas com Multicaixa Express ou com uma referência bancária.',
  'O link fica marcado como pago assim que a MoMenu confirmar.',
  'O valor segue direto para a conta bancária de quem criou o link.',
]

export default async function PayLinkPage({ params }: PageProps) {
  const { slug } = await params
  const view = await getPublicLink(slug)
  if (!view) notFound()

  const { link, owner } = view
  const session = await getOptionalSession().catch(() => null)
  const isOwner = Boolean(session?.user && session.user.id === link.userId)

  const safeNext = encodeURIComponent(`/pagar/${slug}`)
  const status = statusStyles[link.status as keyof typeof statusStyles] ?? statusStyles.active

  const ownerRow = (
    <div className="flex items-center gap-3">
      <InitialsAvatar name={owner.name} tone="gold" size="lg" />
      <div className="min-w-0">
        <p className="truncate font-semibold text-ink">{owner.name}</p>
        <p className="truncate text-sm text-muted-foreground">@{owner.tag}</p>
      </div>
    </div>
  )

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="bg-dotgrid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_top,black,transparent_72%)]"
      />

      <header className="relative mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Logo />
        <span className="inline-flex items-center rounded-full border border-border bg-surface px-2.5 py-1 text-[0.7rem] font-medium text-muted-foreground">
          Pagamentos via MoMenu
        </span>
      </header>

      <main className="relative mx-auto w-full max-w-5xl flex-1 px-4 pt-3 pb-16 sm:px-6 lg:pt-7">
        <div className="mx-auto grid w-full max-w-4xl items-start gap-5 lg:grid-cols-[1.06fr_0.94fr] lg:gap-6">
          <section className="rounded-[2rem] border border-border bg-surface p-6 sm:p-8">
            {link.status === 'paid' ? (
              <div role="status" className="animate-pop">
                <div className="flex items-start justify-between gap-4">
                  <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-gold text-gold-foreground">
                    <Check className="size-7" strokeWidth={2.8} />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-ink px-2.5 py-1 text-[0.65rem] font-bold tracking-[0.12em] text-surface uppercase">
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-gold" />
                    Pago
                  </span>
                </div>

                <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-brand uppercase">
                  Pagamento concluído
                </p>
                <h1 className="mt-2 font-display text-5xl leading-[0.88] font-extrabold tracking-[-0.055em] text-ink sm:text-6xl">
                  Pago.
                </h1>
                <p className="mt-4 leading-relaxed text-pretty text-muted-foreground">
                  O pagamento de{' '}
                  <strong className="font-semibold text-ink">{link.title}</strong> já
                  está com {owner.name}. Obrigado.
                </p>

                <div className="mt-6 rounded-2xl border border-border bg-background/70 p-4 sm:p-5">
                  <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                    Valor pago
                  </p>
                  <p className="mt-1.5 font-display text-[2.4rem] leading-none font-extrabold tracking-[-0.05em] break-words text-ink sm:text-5xl">
                    {formatKz(link.paidAmountCents ?? link.amountCents ?? 0)}
                  </p>
                </div>

                <div className="mt-6 border-t border-dashed border-border pt-5">
                  {ownerRow}
                </div>

                <dl className="mt-5 flex flex-col gap-3 text-sm">
                  {isOwner && link.paidByName ? (
                    <div className="flex items-start justify-between gap-4">
                      <dt className="text-muted-foreground">Pago por</dt>
                      <dd className="text-right font-medium text-ink">{link.paidByName}</dd>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">Data</dt>
                    <dd className="font-medium text-ink">
                      {link.paidAt ? formatDateTime(link.paidAt) : '—'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-muted-foreground">Referência</dt>
                    <dd className="font-mono text-xs font-semibold text-ink">
                      {link.paymentReference ?? '—'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                  {session?.user ? (
                    <Link
                      href={isOwner ? '/app/recebimentos' : '/app'}
                      className={cn(
                        buttonVariants({ size: 'lg' }),
                        'h-11 rounded-xl px-5 text-sm font-semibold',
                      )}
                    >
                      {isOwner ? 'Ver em Recebimentos' : 'Abrir o meu painel'}
                      <ArrowRight className="size-4" />
                    </Link>
                  ) : (
                    <Link
                      href="/"
                      className={cn(
                        buttonVariants({ variant: 'outline', size: 'lg' }),
                        'h-11 rounded-xl px-5 text-sm font-semibold',
                      )}
                    >
                      Conhecer o Paguei
                      <ArrowRight className="size-4" />
                    </Link>
                  )}
                </div>
              </div>
            ) : link.status === 'cancelled' ? (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                    <CircleSlash className="size-7" strokeWidth={2.2} />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[0.65rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                    Cancelado
                  </span>
                </div>
                <p className="mt-5 text-xs font-semibold tracking-[0.18em] text-muted-foreground uppercase">
                  Link indisponível
                </p>
                <h1 className="mt-2 font-display text-4xl leading-[0.92] font-extrabold tracking-[-0.05em] text-balance text-ink sm:text-5xl">
                  Este link foi cancelado.
                </h1>
                <p className="mt-4 leading-relaxed text-pretty text-muted-foreground">
                  Quem criou este link já o fechou. Se ainda precisas de pagar,
                  pede um novo link a {owner.name}.
                </p>
                <div className="mt-6 border-t border-dashed border-border pt-5">
                  {ownerRow}
                </div>
                <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href={session?.user ? '/app' : '/'}
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'lg' }),
                      'h-11 rounded-xl px-5 text-sm font-semibold',
                    )}
                  >
                    {session?.user ? 'Abrir o meu painel' : 'Conhecer o Paguei'}
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold tracking-[0.18em] text-brand uppercase">
                      Link de pagamento
                    </p>
                    <div className="mt-3">{ownerRow}</div>
                  </div>
                  <span
                    className={cn(
                      'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.65rem] font-bold tracking-[0.1em] uppercase',
                      status.pill,
                    )}
                  >
                    <span aria-hidden="true" className={cn('size-1.5 rounded-full', status.dot)} />
                    {status.label}
                  </span>
                </div>

                <h1 className="mt-6 font-display text-3xl leading-[0.96] font-extrabold tracking-[-0.045em] text-balance text-ink sm:text-4xl">
                  {link.title}
                </h1>
                {link.description ? (
                  <p className="mt-3 leading-relaxed text-pretty text-muted-foreground">
                    {link.description}
                  </p>
                ) : null}

                <div className="mt-6 rounded-2xl border border-border bg-background/70 p-4 sm:p-5">
                  <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
                    {link.amountCents != null ? 'Valor a pagar' : 'Valor livre'}
                  </p>
                  {link.amountCents != null ? (
                    <p className="mt-1.5 font-display text-[2.35rem] leading-none font-extrabold tracking-[-0.05em] break-words text-ink sm:text-5xl">
                      {formatKz(link.amountCents)}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      Quem paga escolhe o valor. Diz quanto queres enviar a{' '}
                      {owner.name}.
                    </p>
                  )}
                </div>

                <div className="mt-6 border-t border-dashed border-border pt-6">
                  {isOwner ? (
                    <div className="rounded-2xl border border-gold/50 bg-gold/15 p-4 sm:p-5">
                      <p className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
                        Este link é teu.
                      </p>
                      <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                        Partilha-o com quem te vai pagar. Quando o pagamento
                        entrar, vês tudo em Recebimentos.
                      </p>
                      <Link
                        href="/app/receber"
                        className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-ink underline decoration-brand/50 decoration-2 underline-offset-4 transition-colors hover:text-brand hover:decoration-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                      >
                        Gerir os meus links
                        <ArrowRight className="size-4" />
                      </Link>
                    </div>
                  ) : (
                    <MomenuPaymentForm
                      slug={link.slug}
                      amountCents={link.amountCents}
                    />
                  )}
                </div>

                <p className="mt-6 text-xs text-muted-foreground">
                  Link criado em {formatDateLong(link.createdAt)}
                </p>
              </div>
            )}
          </section>

          <aside className="flex flex-col gap-4">
            <section className="relative overflow-hidden rounded-[1.8rem] bg-ink p-6 text-surface">
              <div aria-hidden="true" className="bg-dotgrid-light absolute inset-0 opacity-30" />
              <div className="relative">
                <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-gold uppercase">
                  <span aria-hidden="true" className="size-2 rotate-45 bg-gold" />
                  Pagar com Paguei
                </p>
                <h2 className="mt-3 font-display text-2xl leading-[1] font-extrabold tracking-[-0.035em] text-balance sm:text-3xl">
                  Multicaixa Express ou referência.
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-pretty text-surface/65">
                  Sem conta, sem saldo: pagas com Multicaixa Express ou geras uma
                  referência bancária. O valor segue direto para quem criou o
                  link — a MoMenu faz o split automaticamente.
                </p>
              </div>
            </section>

            <section className="rounded-[1.6rem] border border-border bg-surface p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-ink">
                O que acontece a seguir
              </h2>
              <ul className="mt-4 flex flex-col gap-3">
                {nextSteps.map((step) => (
                  <li key={step} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                    <span className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-gold text-gold-foreground">
                      <Check className="size-3" strokeWidth={3} />
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5 flex items-center gap-2 border-t border-dashed border-border pt-4 text-xs text-muted-foreground">
                <Clock className="size-3.5 shrink-0" />
                A confirmação do Multicaixa Express é imediata.
              </p>
              {session?.user ? null : (
                <Link
                  href={`/entrar?next=${safeNext}`}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-muted-foreground underline decoration-border decoration-2 underline-offset-4 transition-colors hover:text-ink"
                >
                  Tens uma conta Paguei? Entrar
                </Link>
              )}
            </section>
          </aside>
        </div>
      </main>

      <footer className="relative border-t border-border/70 bg-surface/60 px-4 py-5 text-center">
        <p className="mx-auto max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Pagamentos processados pela MoMenu · Multicaixa Express e referência
          bancária. O Paguei nunca guarda os dados do teu banco.
        </p>
      </footer>
    </div>
  )
}
