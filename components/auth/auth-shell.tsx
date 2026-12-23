import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Logo } from '@/components/brand/logo'

const SNIPPET = `POST /api/v1/payments
Authorization: Bearer sk_live_...

{
  "amount": 2500,
  "method": "mcx",
  "phone": "923456789"
}

→ 201 Created
{
  "id": "pay_4c9a...",
  "status": "pending",
  "currency": "AOA"
}`

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[1fr_0.95fr]">
      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" />
            Voltar ao site
          </Link>
        </div>

        <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          {children}
        </main>

        <p className="text-xs leading-relaxed text-muted-foreground">
          Pagamentos em Kwanzas com Multicaixa Express e referência bancária através da MoMenu.
        </p>
      </div>

      <aside
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-ink text-paper lg:flex lg:flex-col lg:justify-between"
      >
        <div className="bg-blueprint-dark absolute inset-0 opacity-70" />
        <div className="relative flex h-full flex-col justify-between gap-10 p-10 xl:p-14">
          <div>
            <p className="font-mono text-[0.68rem] tracking-[0.16em] text-paper/45 uppercase">
              Paguei Developers
            </p>
            <p className="mt-5 max-w-md text-4xl leading-[1.02] font-semibold tracking-[-0.045em] text-balance text-paper xl:text-5xl">
              Receba em Kwanzas.
              <br />
              <span className="text-brand">Integre em minutos.</span>
            </p>
            <p className="mt-5 max-w-sm text-sm leading-relaxed text-paper/60">
              Uma API, webhooks assinados, checkout embutido e MCP. Cada pagamento confirmado é
              liquidado imediatamente na sua conta bancária.
            </p>
          </div>

          <div className="rounded-xl border border-paper/12 bg-paper/[0.04] p-5">
            <div className="flex items-center justify-between border-b border-paper/10 pb-3">
              <span className="font-mono text-[0.65rem] tracking-wide text-paper/45 uppercase">
                criar pagamento
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[0.62rem] tracking-wide text-money uppercase">
                <span className="size-1.5 rounded-full bg-money" />
                live
              </span>
            </div>
            <pre className="mt-4 overflow-x-auto font-mono text-[0.72rem] leading-relaxed text-paper/80">
              <code>{SNIPPET}</code>
            </pre>
          </div>

          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-t border-paper/10 pt-6">
            {[
              ['Multicaixa Express', 'Confirmação no telemóvel do cliente'],
              ['Referência bancária', 'ATM e homebanking, com prazo'],
              ['Liquidação imediata', 'Direto na conta, sem saldo retido'],
              ['Webhooks assinados', 'HMAC-SHA-256 com repetição'],
            ].map(([title, hint]) => (
              <div key={title}>
                <dt className="text-sm font-medium text-paper">{title}</dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-paper/50">{hint}</dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </div>
  )
}
