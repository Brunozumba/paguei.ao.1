import type { Metadata } from 'next'
import { desc, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { webhookDeliveries, webhookEndpoints } from '@/lib/db/schema'
import { CodeBlock } from '@/components/pay/code-block'
import {
  CreateWebhookForm,
  WebhookEndpointCard,
  type WebhookEndpointView,
} from '@/components/pay/webhook-manager'
import { requireAccount } from '@/lib/pay/account'
import { formatDateTime } from '@/lib/pay/format'
import { parseWebhookEvents } from '@/lib/pay/webhooks'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Webhooks',
}

const VERIFY_SNIPPET = `import { createHmac, timingSafeEqual } from 'node:crypto'

export function verifyPagueiSignature(secret, header, rawBody) {
  const parts = Object.fromEntries(
    header.split(',').map((part) => part.split('=')),
  )
  const expected = createHmac('sha256', secret)
    .update(\`\${parts.t}.\${rawBody}\`)
    .digest('hex')

  const a = Buffer.from(expected, 'utf8')
  const b = Buffer.from(parts.v1 ?? '', 'utf8')
  return a.length === b.length && timingSafeEqual(a, b)
}

// No teu handler:
// const ok = verifyPagueiSignature(
//   process.env.PAGUEI_WEBHOOK_SECRET,
//   req.headers.get('paguei-signature') ?? '',
//   rawBody,
// )
// if (!ok) return new Response('invalid signature', { status: 401 })`

const PAYLOAD_SNIPPET = `{
  "id": "evt_8f2c...",
  "type": "payment.confirmed",
  "createdAt": "2026-12-23T10:15:00.000Z",
  "data": {
    "payment": {
      "id": "pay_4c9a...",
      "object": "payment",
      "status": "paid",
      "method": "mcx",
      "amount": 2500,
      "amountCents": 250000,
      "currency": "AOA",
      "description": "Consultoria",
      "reference": "ENC-1042",
      "paidAt": "2026-12-23T10:15:00.000Z"
    }
  }
}`

export default async function WebhooksPage() {
  const account = await requireAccount()

  const [endpoints, deliveries] = await Promise.all([
    db
      .select()
      .from(webhookEndpoints)
      .where(eq(webhookEndpoints.userId, account.user.id))
      .orderBy(desc(webhookEndpoints.createdAt)),
    db
      .select()
      .from(webhookDeliveries)
      .where(eq(webhookDeliveries.userId, account.user.id))
      .orderBy(desc(webhookDeliveries.createdAt))
      .limit(20),
  ])

  const endpointViews: WebhookEndpointView[] = endpoints.map((endpoint) => ({
    id: endpoint.id,
    url: endpoint.url,
    description: endpoint.description,
    secret: endpoint.secret,
    events: parseWebhookEvents(endpoint.events),
    status: endpoint.status,
    createdAt: endpoint.createdAt.toISOString(),
  }))

  return (
    <div className="flex flex-col gap-7">
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_minmax(0,380px)] lg:items-start">
        <div className="flex flex-col gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">Endpoints</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Avisamos o teu servidor assim que um pagamento é criado, confirmado ou falhado. Cada
              entrega é assinada com HMAC-SHA-256 e repetida até 3 vezes em caso de falha.
            </p>
          </div>

          {endpointViews.length > 0 ? (
            endpointViews.map((endpoint) => (
              <WebhookEndpointCard key={endpoint.id} endpoint={endpoint} />
            ))
          ) : (
            <div className="rounded-2xl border border-dashed border-input bg-surface p-8 text-center">
              <p className="font-medium text-ink">Ainda sem endpoints.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Adiciona o URL do teu servidor para receberes os eventos em tempo real.
              </p>
            </div>
          )}
        </div>

        <div className="panel p-5 lg:sticky lg:top-6">
          <h2 className="font-display text-lg font-extrabold tracking-[-0.03em] text-ink">Novo endpoint</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Geramos um segredo <code className="font-mono">whsec_…</code> para validares as
            assinaturas.
          </p>
          <div className="mt-4">
            <CreateWebhookForm />
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">Entregas recentes</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Últimas 20 tentativas de entrega, incluindo eventos de teste.
            </p>
          </div>
        </div>

        {deliveries.length > 0 ? (
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <ul className="divide-y divide-border">
              {deliveries.map((delivery) => (
                <li key={delivery.id}>
                  <details className="group">
                    <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3 transition-colors hover:bg-background/70 focus-visible:bg-background/70 focus-visible:outline-none [&::-webkit-details-marker]:hidden">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-mono text-[0.62rem] tracking-wide uppercase',
                          delivery.success
                            ? 'bg-money-soft text-money'
                            : 'bg-destructive/10 text-destructive',
                        )}
                      >
                        {delivery.success ? 'Entregue' : 'Falhou'}
                      </span>
                      <span className="font-mono text-xs text-ink">{delivery.event}</span>
                      <span className="min-w-0 flex-1 truncate font-mono text-[0.68rem] text-muted-foreground">
                        {delivery.url}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground">
                        {delivery.statusCode ? `HTTP ${delivery.statusCode}` : 'sem resposta'} ·{' '}
                        {delivery.attempts}x
                      </span>
                      <span className="font-mono text-[0.68rem] text-muted-foreground">
                        {formatDateTime(delivery.createdAt)}
                      </span>
                    </summary>
                    <div className="border-t border-border bg-background/40 px-4 py-4">
                      {delivery.error ? (
                        <p className="mb-3 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 font-mono text-xs text-destructive">
                          {delivery.error}
                        </p>
                      ) : null}
                      <CodeBlock
                        code={delivery.payload}
                        title={`${delivery.event} · ${delivery.eventId}`}
                        language="json"
                        tone="light"
                      />
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-input bg-surface p-8 text-center">
            <p className="font-medium text-ink">Sem entregas ainda.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Usa &quot;Enviar teste&quot; num endpoint para veres a primeira entrega aqui.
            </p>
          </div>
        )}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
            Formato do evento
          </h2>
          <CodeBlock code={PAYLOAD_SNIPPET} title="evento recebido" language="json" tone="light" />
        </div>
        <div>
          <h2 className="mb-2 font-display text-lg font-extrabold tracking-[-0.03em] text-ink">
            Verificar a assinatura
          </h2>
          <CodeBlock code={VERIFY_SNIPPET} title="Node.js" language="js" />
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            Headers enviados:{' '}
            <code className="font-mono">paguei-signature: t=&lt;ts&gt;,v1=&lt;hex&gt;</code>,{' '}
            <code className="font-mono">paguei-event-id</code> e{' '}
            <code className="font-mono">paguei-event-type</code>. Processa de forma idempotente por{' '}
            <code className="font-mono">paguei-event-id</code>.
          </p>
        </div>
      </section>
    </div>
  )
}
