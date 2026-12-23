import type { Metadata } from 'next'
import { BarChart } from '@/components/pay/bar-chart'
import { requireAccount } from '@/lib/pay/account'
import { formatDateTime } from '@/lib/pay/format'
import { getApiUsage } from '@/lib/pay/usage'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Consumo da API',
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4 sm:p-5">
      <p className="label-mono text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-[-0.03em] tabular-nums text-ink">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

function statusTone(status: number) {
  if (status < 300) return 'bg-money-soft text-money'
  if (status < 500) return 'bg-warning-soft text-warning'
  return 'bg-destructive/10 text-destructive'
}

export default async function UsagePage() {
  const account = await requireAccount()
  const usage = await getApiUsage(account.user.id)
  const successRate =
    usage.totalRequests > 0
      ? Math.round((usage.successRequests / usage.totalRequests) * 100)
      : 100

  return (
    <div className="flex flex-col gap-6">
      <section aria-label="Resumo de consumo" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          label="Pedidos (30 dias)"
          value={String(usage.totalRequests)}
          hint="API REST e MCP"
        />
        <Stat label="Taxa de sucesso" value={`${successRate}%`} hint={`${usage.successRequests} com resposta 2xx/3xx`} />
        <Stat label="Latência média" value={`${usage.avgDurationMs} ms`} />
        <Stat label="Erros" value={String(usage.errorRequests)} hint="Respostas 4xx e 5xx" />
      </section>

      <section className="rounded-xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em] text-ink">Pedidos por dia</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Últimos 14 dias · inclui chamadas com erro de autenticação
            </p>
          </div>
          <span className="rounded-md bg-muted px-2 py-1 font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase">
            Limite 120/min por chave
          </span>
        </div>
        <div className="mt-5">
          <BarChart
            data={usage.daily.map((point) => ({
              label: point.label,
              value: point.value,
              secondary: point.secondary,
            }))}
            tone="ink"
            formatValue={(value) => `${value} pedidos`}
            formatSecondary={(value) => `${value} erros`}
            emptyLabel="As chamadas à API aparecem aqui"
          />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-ink">Por endpoint</h2>
          {usage.endpoints.length > 0 ? (
            <ul className="mt-3 divide-y divide-border">
              {usage.endpoints.map((endpoint) => (
                <li key={`${endpoint.method}-${endpoint.path}`} className="py-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate font-mono text-xs text-ink">
                      <span className="text-muted-foreground">{endpoint.method}</span>{' '}
                      {endpoint.path}
                    </span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-ink">
                      {endpoint.count}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {endpoint.avgMs} ms em média
                    {endpoint.errors > 0 ? ` · ${endpoint.errors} com erro` : ' · sem erros'}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 rounded-lg border border-dashed border-border bg-background/60 px-4 py-6 text-center text-sm text-muted-foreground">
              Ainda não há chamadas registadas.
            </p>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="text-base font-semibold tracking-[-0.02em] text-ink">
            Pedidos recentes
          </h2>
          {usage.recent.length > 0 ? (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[480px] text-left">
                <thead>
                  <tr className="border-b border-border">
                    <th className="label-mono py-2 pr-4 font-medium text-muted-foreground">
                      Endpoint
                    </th>
                    <th className="label-mono px-2 py-2 font-medium text-muted-foreground">Estado</th>
                    <th className="label-mono px-2 py-2 text-right font-medium text-muted-foreground">
                      Duração
                    </th>
                    <th className="label-mono py-2 pl-4 text-right font-medium text-muted-foreground">
                      Quando
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {usage.recent.map((request) => (
                    <tr key={request.id}>
                      <td className="max-w-[220px] py-2.5 pr-4">
                        <span className="block truncate font-mono text-xs text-ink">
                          <span className="text-muted-foreground">{request.method}</span>{' '}
                          {request.path}
                        </span>
                        <span className="mt-0.5 block font-mono text-[0.62rem] text-muted-foreground uppercase">
                          {request.source}
                        </span>
                      </td>
                      <td className="px-2 py-2.5">
                        <span
                          className={cn(
                            'inline-flex rounded-full px-2 py-0.5 font-mono text-[0.65rem] font-medium',
                            statusTone(request.status),
                          )}
                        >
                          {request.status}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono text-xs whitespace-nowrap tabular-nums text-muted-foreground">
                        {request.durationMs} ms
                      </td>
                      <td className="py-2.5 pl-4 text-right text-xs whitespace-nowrap text-muted-foreground">
                        {formatDateTime(request.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-3 rounded-lg border border-dashed border-border bg-background/60 px-4 py-6 text-center text-sm text-muted-foreground">
              Faz a tua primeira chamada com a chave secreta para começares a ver o consumo.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
