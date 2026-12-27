import Link from 'next/link'
import { ArrowUpRight, Link2, Landmark } from 'lucide-react'
import { CopyButton } from '@/components/app/copy-button'
import { buttonVariants } from '@/components/ui/button'
import { formatKz } from '@/lib/paguei/format'
import { cn } from '@/lib/utils'

export function ReceivedCard({
  receivedCents,
  grossCents,
  momenuFeeCents,
  pagueiFeeCents,
  tag,
  payoutIban,
  payoutReady,
}: {
  receivedCents: number
  grossCents: number
  momenuFeeCents: number
  pagueiFeeCents: number
  tag: string
  payoutIban: string | null
  payoutReady: boolean
}) {
  const ibanTail = payoutIban ? payoutIban.slice(-4) : null

  return (
    <section className="relative flex h-full flex-col overflow-hidden rounded-[1.9rem] bg-ink p-6 text-surface sm:p-8">
      <div aria-hidden="true" className="bg-dotgrid-light absolute inset-0 opacity-30" />

      <div className="relative">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-[0.18em] text-surface/55 uppercase">
              Recebido este mês
            </p>
            <p className="mt-2 font-display text-[2.65rem] leading-[0.92] font-extrabold tracking-[-0.055em] break-words sm:text-[3.4rem] lg:text-[3.75rem]">
              {formatKz(receivedCents)}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-surface/65">
              {grossCents > 0
                ? `Pagaram ${formatKz(grossCents)}. A MoMenu reteve ${formatKz(
                    momenuFeeCents,
                  )} e o Paguei ${formatKz(
                    pagueiFeeCents,
                  )}. O resto caiu direto na tua conta bancária.`
                : 'Ainda sem pagamentos este mês. O valor de cada pagamento cai direto na tua conta bancária.'}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-[0.7rem] font-semibold tracking-[0.16em] text-surface/45 uppercase">
            O teu @paguei
          </span>
          <CopyButton
            value={`@${tag}`}
            label={`@${tag}`}
            copiedLabel={`@${tag}`}
            variant="ghost"
            size="sm"
            className="h-8 rounded-full bg-surface/10 px-3 font-mono text-xs font-medium text-surface hover:bg-surface/20 hover:text-surface"
            toastMessage="Tag @paguei copiada."
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface/10 px-3 py-1.5 text-[0.7rem] font-medium text-surface/70">
            <Landmark className="size-3.5" />
            {payoutReady && ibanTail
              ? `IBAN •••• ${ibanTail}`
              : 'Conta bancária por configurar'}
          </span>
        </div>
      </div>

      <div className="relative mt-8 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
        <Link
          href="/app/receber"
          className={cn(
            buttonVariants({ size: 'lg' }),
            'h-11 gap-2 rounded-full px-5 text-sm font-semibold',
          )}
        >
          <Link2 className="size-4" strokeWidth={2.5} />
          Criar link de pagamento
        </Link>
        <Link
          href={payoutReady ? '/app/recebimentos' : '/app/conta'}
          className={cn(
            buttonVariants({ variant: 'outline', size: 'lg' }),
            'h-11 gap-2 rounded-full border-surface/25 bg-transparent px-5 text-sm font-semibold text-surface hover:bg-surface/10 hover:text-surface',
          )}
        >
          {payoutReady ? 'Ver recebimentos' : 'Configurar recebimento'}
          <ArrowUpRight className="size-4" strokeWidth={2.5} />
        </Link>
      </div>
    </section>
  )
}
