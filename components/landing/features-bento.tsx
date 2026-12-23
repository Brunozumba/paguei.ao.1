import Link from 'next/link'
import {
  ArrowUpRight,
  Code2,
  FileText,
  LayoutDashboard,
  Link2,
  Percent,
  Wallet,
} from 'lucide-react'
import { Arrow3D } from '@/components/landing/arrow-3d'

function Card({
  icon: Icon,
  title,
  children,
  className,
  tone = 'default',
}: {
  icon: typeof Wallet
  title: string
  children: React.ReactNode
  className?: string
  tone?: 'default' | 'brand' | 'ink'
}) {
  return (
    <article
      className={[
        'flex flex-col rounded-[1.75rem] border p-6 sm:p-7',
        tone === 'brand' ? 'border-brand-soft bg-brand-soft' : '',
        tone === 'ink' ? 'border-ink bg-ink text-paper' : '',
        tone === 'default' ? 'border-border bg-surface' : '',
        className ?? '',
      ].join(' ')}
    >
      <div className="flex items-center gap-3">
        <span
          className={[
            'inline-flex size-11 shrink-0 items-center justify-center rounded-xl',
            tone === 'brand' ? 'bg-brand text-brand-foreground' : '',
            tone === 'ink' ? 'bg-paper/10 text-sun' : '',
            tone === 'default' ? 'bg-ink text-paper' : '',
          ].join(' ')}
        >
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <h3
          className={[
            'font-display text-xl font-extrabold tracking-[-0.025em]',
            tone === 'ink' ? 'text-paper' : 'text-ink',
          ].join(' ')}
        >
          {title}
        </h3>
      </div>
      <div
        className={[
          'mt-3 flex flex-1 flex-col text-sm leading-relaxed',
          tone === 'ink' ? 'text-paper/75' : 'text-muted-foreground',
        ].join(' ')}
      >
        {children}
      </div>
    </article>
  )
}

export function FeaturesBento() {
  return (
    <section id="vantagens" className="scroll-mt-20 border-b border-border bg-surface py-16 sm:py-24">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="label-mono text-brand">Vantagens</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-4xl">
            Feito para te poupar tempo e dinheiro.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-pretty text-muted-foreground">
            Sem taxas escondidas, sem folhas de cálculo e sem complicações. Só o essencial para
            receberes bem.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card
            icon={Wallet}
            title="Dinheiro direto na tua conta"
            tone="brand"
            className="md:col-span-2"
          >
            <p className="max-w-md">
              Cada pagamento confirmado segue para a tua conta bancária. Sem saldo retido e sem
              esperar pelo fim do mês.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-white/60 bg-surface p-3.5">
              <span className="rounded-xl border border-border bg-surface px-3 py-2 text-sm font-semibold text-ink shadow-sm">
                Cliente paga <span className="text-money">Kz 15.000</span>
              </span>
              <Arrow3D className="h-7 w-11 shrink-0" />
              <span className="rounded-xl bg-ink px-3 py-2 text-sm font-semibold text-paper">
                A tua conta bancária
              </span>
            </div>
          </Card>

          <Card icon={Percent} title="Só 2% por venda">
            <p>Sem mensalidade e sem taxa de adesão. Só pagas quando recebes.</p>
            <p className="mt-5 font-display text-6xl leading-none font-extrabold tracking-[-0.05em] text-ink">
              2<span className="text-brand">%</span>
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Descontado automaticamente em cada pagamento confirmado.
            </p>
          </Card>

          <Card icon={FileText} title="Fatura automática">
            <p>
              O teu cliente adiciona o NIF e recebe a fatura. Menos papelada e menos dores de cabeça
              para ti.
            </p>
          </Card>

          <Card icon={Link2} title="Link de pagamento">
            <p>
              Cria um link com o valor que quiseres, envia no WhatsApp e recebe em segundos. Sem
              site nem aplicação.
            </p>
          </Card>

          <Card icon={LayoutDashboard} title="Painel simples">
            <p>
              Vê o que entrou, o que está pendente e o histórico de cada cliente — no telemóvel ou no
              computador.
            </p>
          </Card>

          <Card icon={Code2} title="Tens um site ou uma app?" tone="ink" className="md:col-span-2 lg:col-span-3">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <p className="max-w-xl">
                Também podes automatizar cobranças com a nossa API REST, checkout embutido, webhooks
                assinados e servidor MCP. Está tudo explicado na documentação.
              </p>
              <Link
                href="/docs"
                className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-paper px-5 text-sm font-bold text-ink transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                Ler documentação
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </section>
  )
}
