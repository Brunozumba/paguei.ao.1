import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Logo } from '@/components/brand/logo'
import { CodeBlock } from '@/components/pay/code-block'
import { IntegrationSnippets } from '@/components/pay/integration-snippets'
import { buttonVariants } from '@/components/ui/button'
import { getOptionalSession } from '@/lib/pay/account'
import { getBaseUrl } from '@/lib/pay/url'
import { cn } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Documentação da API',
  description:
    'Referência da API Paguei: pagamentos Multicaixa Express e referência bancária, cobranças, checkout embutido, webhooks assinados e servidor MCP.',
}

const TOC = [
  { id: 'inicio', label: 'Começar rápido' },
  { id: 'autenticacao', label: 'Autenticação' },
  { id: 'pagamentos', label: 'Pagamentos' },
  { id: 'cobrancas', label: 'Cobranças' },
  { id: 'checkout', label: 'Checkout & iframe' },
  { id: 'webhooks', label: 'Webhooks' },
  { id: 'mcp', label: 'Servidor MCP' },
  { id: 'liquidacao', label: 'Liquidação e faturas' },
  { id: 'erros', label: 'Erros' },
]

function Section({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string
  eyebrow: string
  title: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border pt-10 first:border-t-0 first:pt-0">
      <p className="label-mono text-brand">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-ink">{title}</h2>
      <div className="mt-4 flex flex-col gap-4 text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  )
}

function Endpoint({
  method,
  path,
  children,
}: {
  method: string
  path: string
  children?: React.ReactNode
}) {
  return (
    <div className="rounded-lg border border-border bg-background/60 px-3.5 py-2.5">
      <div className="flex items-center gap-3">
        <span className="font-mono text-[0.7rem] font-semibold tracking-wide text-brand uppercase">
          {method}
        </span>
        <code className="font-mono text-xs text-ink">{path}</code>
      </div>
      {children ? (
        <div className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{children}</div>
      ) : null}
    </div>
  )
}

function ParamTable({ rows }: { rows: Array<[string, string, string]> }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full min-w-[520px] text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-background/60">
            <th className="label-mono px-4 py-2.5 font-medium text-muted-foreground">Campo</th>
            <th className="label-mono px-4 py-2.5 font-medium text-muted-foreground">Tipo</th>
            <th className="label-mono px-4 py-2.5 font-medium text-muted-foreground">Descrição</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map(([name, type, description]) => (
            <tr key={name}>
              <td className="px-4 py-2.5 align-top font-mono text-xs text-ink">{name}</td>
              <td className="px-4 py-2.5 align-top font-mono text-[0.7rem] text-muted-foreground">
                {type}
              </td>
              <td className="px-4 py-2.5 align-top text-muted-foreground">{description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default async function DocsPage() {
  const [baseUrl, session] = await Promise.all([getBaseUrl(), getOptionalSession().catch(() => null)])
  const isAuthed = Boolean(session?.user)

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Logo />
            <span className="hidden rounded-md border border-border bg-surface px-2 py-0.5 font-mono text-[0.65rem] tracking-wide text-muted-foreground uppercase sm:inline">
              Docs
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Site</span>
            </Link>
            <Link
              href={isAuthed ? '/app' : '/criar-conta'}
              className={cn(buttonVariants(), 'h-9 gap-1.5 rounded-lg px-3.5')}
            >
              {isAuthed ? 'Abrir painel' : 'Criar conta'}
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[200px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <nav aria-label="Índice da documentação" className="sticky top-24">
            <p className="label-mono text-muted-foreground">Nesta página</p>
            <ul className="mt-3 flex flex-col gap-1">
              {TOC.map((item) => (
                <li key={item.id}>
                  <a
                    href={`#${item.id}`}
                    className="block rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-surface hover:text-ink focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className="flex min-w-0 flex-col gap-12">
          <div>
            <p className="label-mono text-brand">Paguei Developers</p>
            <h1 className="mt-3 text-4xl font-semibold tracking-[-0.045em] text-balance text-ink">
              Documentação da API
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-pretty text-muted-foreground">
              Recebe pagamentos em Kwanzas por Multicaixa Express ou referência bancária, cria
              cobranças com checkout alojado ou embutido, e acompanha tudo por webhooks assinados.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3">
              <span className="label-mono text-muted-foreground">Base URL</span>
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink">{baseUrl}</code>
            </div>
          </div>

          <Section id="inicio" eyebrow="00" title="Começar rápido">
            <p>
              Cria a tua conta, copia a chave secreta do painel e escolhe como queres integrar: API
              REST, checkout alojado, iframe ou servidor MCP. Todos os caminhos usam o mesmo motor de
              pagamentos e os mesmos webhooks.
            </p>
            <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <IntegrationSnippets baseUrl={baseUrl} />
            </div>
          </Section>

          <Section id="autenticacao" eyebrow="01" title="Autenticação">
            <p>
              Todas as chamadas à API usam a chave secreta do comerciante no header{' '}
              <code className="font-mono text-xs text-ink">Authorization: Bearer sk_live_…</code>. O
              header <code className="font-mono text-xs text-ink">x-api-key</code> também é aceite.
              A chave é gerada automaticamente quando crias a conta e nunca deve ser exposta no
              browser.
            </p>
            <CodeBlock
              title="autenticação"
              language="bash"
              code={`curl ${baseUrl}/api/v1/me \\
  -H "Authorization: Bearer sk_live_..."`}
            />
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                ['120 pedidos/min', 'Limite por chave. Em excesso devolve 429 com Retry-After.'],
                ['Idempotency-Key', 'Header opcional (8–120 caracteres) para repetir sem duplicar.'],
                ['Só servidor', 'Chama a API do teu backend. Nunca coloques a chave secreta em HTML.'],
              ].map(([title, hint]) => (
                <div key={title} className="rounded-xl border border-border bg-surface p-4">
                  <p className="font-mono text-xs font-semibold text-ink">{title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p>
                </div>
              ))}
            </div>
          </Section>

          <Section id="pagamentos" eyebrow="02" title="Pagamentos">
            <p>
              Um pagamento é uma cobrança de um valor em Kwanzas. Com{' '}
              <code className="font-mono text-xs text-ink">method: &quot;mcx&quot;</code> o cliente
              recebe o pedido no Multicaixa Express; com{' '}
              <code className="font-mono text-xs text-ink">method: &quot;reference&quot;</code> é
              emitida uma referência bancária com entidade, número e prazo.
            </p>
            <Endpoint method="POST" path="/api/v1/payments">
              Cria um pagamento. Devolve o objeto do pagamento com HTTP 201.
            </Endpoint>
            <ParamTable
              rows={[
                ['amount', 'number', 'Valor em Kwanzas (ex.: 2500 ou 2500.50). Mínimo Kz 100,00.'],
                ['method', 'string', '"mcx" (por omissão) ou "reference".'],
                ['phone', 'string', 'Telemóvel angolano do cliente, ex.: 923456789. Obrigatório.'],
                ['description', 'string', 'Descrição na fatura e no extrato. Máx. 160 caracteres.'],
                ['reference', 'string', 'Tua referência para reconciliação. Máx. 120 caracteres.'],
                ['customer', 'object', '{ name, nif, email }. Nome só entra na fatura com NIF real.'],
                ['metadata', 'object', 'Dados livres, até 4 KB e 50 chaves.'],
              ]}
            />
            <CodeBlock
              title="POST /api/v1/payments"
              code={`curl -X POST ${baseUrl}/api/v1/payments \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: pedido-0001" \\
  -d '{
    "amount": 2500,
    "method": "mcx",
    "phone": "923456789",
    "description": "Consultoria",
    "reference": "ENC-1042",
    "customer": { "name": "Ana Manuel", "nif": "5417012345" }
  }'`}
            />
            <CodeBlock
              tone="light"
              title="201 Created — Multicaixa Express"
              language="json"
              code={`{
  "id": "pay_4c9a7f2b...",
  "object": "payment",
  "status": "pending",
  "method": "mcx",
  "amount": 2500,
  "amountCents": 250000,
  "currency": "AOA",
  "description": "Consultoria",
  "reference": "ENC-1042",
  "phone": "244923456789",
  "customer": { "name": "Ana Manuel", "nif": "5417012345", "email": null },
  "metadata": null,
  "paymentLinkId": null,
  "source": "api",
  "bankReference": null,
  "invoiceUrl": null,
  "failureReason": null,
  "paidAt": null,
  "createdAt": "2026-12-23T10:14:52.000Z"
}`}
            />
            <p>
              Para <code className="font-mono text-xs text-ink">method: &quot;reference&quot;</code>{' '}
              o pagamento fica <code className="font-mono text-xs text-ink">pending</code> e a
              resposta inclui <code className="font-mono text-xs text-ink">bankReference</code> com{' '}
              <code className="font-mono text-xs text-ink">entity</code>,{' '}
              <code className="font-mono text-xs text-ink">referenceNumber</code> e{' '}
              <code className="font-mono text-xs text-ink">dueDate</code>. A confirmação chega sempre
              por webhook (<code className="font-mono text-xs text-ink">payment.confirmed</code>).
            </p>
            <h3 className="mt-2 text-base font-semibold tracking-[-0.02em] text-ink">
              Estados de um pagamento
            </h3>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                ['pending', 'À espera de autorização no Multicaixa Express ou do pagamento da referência.'],
                ['paid', 'Confirmado. O valor foi liquidado na conta bancária do comerciante.'],
                ['failed', 'Recusado ou expirado. Não há cobrança.'],
              ].map(([status, hint]) => (
                <div key={status} className="rounded-xl border border-border bg-surface p-4">
                  <p className="font-mono text-xs font-semibold text-ink">{status}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p>
                </div>
              ))}
            </div>

            <Endpoint method="GET" path="/api/v1/payments/:id">
              Devolve o pagamento atual. Usa <code className="font-mono text-xs">404 PAYMENT_NOT_FOUND</code>{' '}
              se não existir ou pertencer a outro comerciante.
            </Endpoint>
            <Endpoint method="GET" path="/api/v1/payments?status=&limit=">
              Lista pagamentos, mais recentes primeiro. <code className="font-mono text-xs">status</code>{' '}
              aceita pending, paid ou failed. <code className="font-mono text-xs">limit</code> vai de
              1 a 100 (20 por omissão). Resposta: {'{ object: "list", data: [...], hasMore }'}.
            </Endpoint>
            <Endpoint method="GET" path="/api/v1/me">
              Dados do comerciante e a chave publicável da chave usada.
            </Endpoint>
          </Section>

          <Section id="cobrancas" eyebrow="03" title="Cobranças (payment links)">
            <p>
              Uma cobrança é um link de checkout reutilizável com valor fixo ou livre. Podes criar
              no painel ou pela API. O cliente final escolhe Multicaixa Express ou referência
              bancária na página de pagamento.
            </p>
            <Endpoint method="POST" path="/api/v1/links">
              Cria uma cobrança. Corpo: <code className="font-mono text-xs">title</code> (obrigatório),{' '}
              <code className="font-mono text-xs">description</code> e{' '}
              <code className="font-mono text-xs">amount</code> (opcional, em Kwanzas; omite para
              valor livre).
            </Endpoint>
            <CodeBlock
              title="POST /api/v1/links"
              code={`curl -X POST ${baseUrl}/api/v1/links \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{ "title": "Sessão de fotografia", "amount": 15000 }'`}
            />
            <CodeBlock
              tone="light"
              title="201 Created"
              language="json"
              code={`{
  "id": "plink_9a2f...",
  "object": "payment_link",
  "title": "Sessão de fotografia",
  "description": null,
  "amount": 15000,
  "amountCents": 1500000,
  "currency": "AOA",
  "status": "active",
  "url": "${baseUrl}/pagar/k7m2xp9qab",
  "createdAt": "2026-12-23T10:20:00.000Z"
}`}
            />
            <Endpoint method="GET" path="/api/v1/links">
              Lista as cobranças do comerciante.
            </Endpoint>
            <Endpoint method="GET" path="/api/v1/links/:id">
              Detalhe de uma cobrança.
            </Endpoint>
          </Section>

          <Section id="checkout" eyebrow="04" title="Checkout alojado e iframe">
            <p>
              O URL devolvido em <code className="font-mono text-xs text-ink">url</code> abre o
              checkout alojado do Paguei. Acrescenta{' '}
              <code className="font-mono text-xs text-ink">?embed=1</code> para uma versão sem
              margens, pronta a embutir num iframe.
            </p>
            <CodeBlock
              title="iframe"
              language="html"
              code={`<iframe
  src="${baseUrl}/pagar/k7m2xp9qab?embed=1"
  title="Sessão de fotografia"
  style="width:100%;max-width:480px;height:680px;border:0;border-radius:16px"
  loading="lazy"
></iframe>`}
            />
            <p>
              O checkout valida o valor e o telefone no servidor, inicia o pagamento em nome do
              comerciante e mostra o estado em tempo real. Cada pagamento criado por um link aparece
              no painel com origem <code className="font-mono text-xs text-ink">checkout</code> e o{' '}
              <code className="font-mono text-xs text-ink">paymentLinkId</code> correspondente.
            </p>
          </Section>

          <Section id="webhooks" eyebrow="05" title="Webhooks">
            <p>
              Configura endpoints HTTPS no painel (Desenvolvedores → Webhooks). Cada endpoint tem um
              segredo <code className="font-mono text-xs text-ink">whsec_…</code> e escolhe os
              eventos que quer receber. As entregas são feitas por ordem, com até 3 tentativas e
              timeout de 8 segundos; considera a entrega bem-sucedida apenas com resposta 2xx.
            </p>
            <div className="grid gap-2 sm:grid-cols-3">
              {[
                ['payment.created', 'Pagamento criado (pendente, pago ou falhado no momento).'],
                ['payment.confirmed', 'Pagamento confirmado e liquidado na conta do comerciante.'],
                ['payment.failed', 'Pagamento recusado ou expirado.'],
              ].map(([event, hint]) => (
                <div key={event} className="rounded-xl border border-border bg-surface p-4">
                  <p className="font-mono text-xs font-semibold text-ink">{event}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{hint}</p>
                </div>
              ))}
            </div>
            <CodeBlock
              tone="light"
              title="payload"
              language="json"
              code={`{
  "id": "evt_8f2c...",
  "type": "payment.confirmed",
  "createdAt": "2026-12-23T10:15:00.000Z",
  "data": {
    "payment": {
      "id": "pay_4c9a7f2b...",
      "status": "paid",
      "amount": 2500,
      "currency": "AOA",
      "method": "mcx",
      "reference": "ENC-1042",
      "paidAt": "2026-12-23T10:15:00.000Z"
    }
  }
}`}
            />
            <ParamTable
              rows={[
                ['paguei-signature', 't=<unix>,v1=<hex>', 'HMAC-SHA-256 do corpo: HMAC(segredo, t + "." + corpo).'],
                ['paguei-event-id', 'string', 'Estável entre tentativas. Usa para processar uma única vez.'],
                ['paguei-event-type', 'string', 'O mesmo valor de type no corpo.'],
              ]}
            />
            <CodeBlock
              title="verificar assinatura (Node.js)"
              language="js"
              code={`import { createHmac, timingSafeEqual } from 'node:crypto'

export function verify(secret, header, rawBody) {
  const parts = Object.fromEntries(
    header.split(',').map((part) => part.split('=')),
  )
  const expected = createHmac('sha256', secret)
    .update(\`\${parts.t}.\${rawBody}\`)
    .digest('hex')
  const a = Buffer.from(expected)
  const b = Buffer.from(parts.v1 ?? '')
  return a.length === b.length && timingSafeEqual(a, b)
}`}
            />
            <p>
              Usa o corpo bruto (<code className="font-mono text-xs text-ink">request.text()</code>)
              antes de fazer <code className="font-mono text-xs text-ink">JSON.parse</code>. Podes
              reenviar um evento de teste em qualquer momento no painel.
            </p>
          </Section>

          <Section id="mcp" eyebrow="06" title="Servidor MCP">
            <p>
              O Paguei expõe um servidor MCP (Streamable HTTP) para agentes de IA criarem
              pagamentos e cobranças em teu nome. A autenticação usa a mesma chave secreta.
            </p>
            <Endpoint method="POST" path="/api/mcp">
              Endpoint JSON-RPC 2.0. Suporta <code className="font-mono text-xs">initialize</code>,{' '}
              <code className="font-mono text-xs">tools/list</code> e{' '}
              <code className="font-mono text-xs">tools/call</code>.
            </Endpoint>
            <CodeBlock
              title="configuração do cliente MCP"
              language="json"
              code={`{
  "mcpServers": {
    "paguei": {
      "type": "http",
      "url": "${baseUrl}/api/mcp",
      "headers": {
        "Authorization": "Bearer sk_live_..."
      }
    }
  }
}`}
            />
            <ParamTable
              rows={[
                ['create_payment', 'amount, phone, method?, description?, customer?, metadata?', 'Cria um pagamento Multicaixa Express ou referência.'],
                ['get_payment', 'id', 'Consulta o estado de um pagamento.'],
                ['list_payments', 'status?, limit?', 'Lista os pagamentos mais recentes.'],
                ['create_payment_link', 'title, description?, amount?', 'Cria uma cobrança e devolve o link e o snippet de iframe.'],
                ['list_payment_links', '—', 'Lista as cobranças do comerciante.'],
              ]}
            />
            <CodeBlock
              title="chamada tools/call"
              language="bash"
              code={`curl -X POST ${baseUrl}/api/mcp \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "create_payment",
      "arguments": { "amount": 2500, "phone": "923456789", "method": "mcx" }
    }
  }'`}
            />
          </Section>

          <Section id="liquidacao" eyebrow="07" title="Liquidação e faturas">
            <p>
              O Paguei não é uma carteira e não retém saldo. Cada pagamento confirmado é liquidado
              imediatamente na conta bancária que verificaste no portal da MoMenu, com a taxa de 2%
              descontada. Por isso, precisas de ter uma conta bancária verificada na MoMenu para
              começares a receber.
            </p>
            <p>
              Os pagamentos geram automaticamente a fatura-recibo (FR) na plataforma MoMenu, com
              registo na AGT. O link assinado da fatura chega no campo{' '}
              <code className="font-mono text-xs text-ink">invoiceUrl</code> do pagamento, no webhook{' '}
              <code className="font-mono text-xs text-ink">payment.confirmed</code> e no evento{' '}
              <code className="font-mono text-xs text-ink">invoice.created</code>.
            </p>
            <div className="rounded-xl border border-border bg-surface p-4 text-sm">
              <p className="font-medium text-ink">Boas práticas</p>
              <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 text-muted-foreground marker:text-brand">
                <li>Confirma o pagamento pelo webhook antes de entregares o produto ou serviço.</li>
                <li>Usa `reference` para reconciliar com a tua encomenda.</li>
                <li>Repete pedidos de criação com a mesma `Idempotency-Key` em caso de erro de rede.</li>
                <li>Valida sempre a assinatura e processa eventos de forma idempotente.</li>
              </ul>
            </div>
          </Section>

          <Section id="erros" eyebrow="08" title="Erros">
            <p>
              Os erros seguem sempre o mesmo formato:{' '}
              <code className="font-mono text-xs text-ink">
                {'{ "error": { "code", "message", "requestId" } }'}
              </code>
              . Usa o <code className="font-mono text-xs text-ink">requestId</code> para suporte.
            </p>
            <ParamTable
              rows={[
                ['MISSING_API_KEY', '401', 'Falta o header Authorization ou x-api-key.'],
                ['INVALID_API_KEY', '401', 'Chave desconhecida ou desativada.'],
                ['RATE_LIMIT_EXCEEDED', '429', 'Mais de 120 pedidos por minuto. Respeita Retry-After.'],
                ['INVALID_PAYLOAD', '400', 'Corpo inválido ou campo obrigatório em falta.'],
                ['INVALID_AMOUNT / BELOW_MINIMUM / ABOVE_MAXIMUM', '400', 'Valor inválido ou fora dos limites.'],
                ['INVALID_PHONE', '400', 'Número angolano inválido.'],
                ['INVALID_NIF', '400', 'NIF fora do formato 9–14 alfanumérico.'],
                ['INVALID_IDEMPOTENCY_KEY', '400', 'Formato inválido da Idempotency-Key.'],
                ['PAYMENT_NOT_FOUND', '404', 'Pagamento inexistente ou de outro comerciante.'],
                ['LINK_NOT_FOUND', '404', 'Cobrança inexistente ou de outro comerciante.'],
                ['PAYMENT_ENGINE_NOT_CONFIGURED', '503', 'Motor Multicaixa sem configuração.'],
                ['PROVIDER_ERROR', '402', 'Pagamento recusado pelo emissor ou número sem Multicaixa Express.'],
                ['INTERNAL_ERROR', '500', 'Erro inesperado. Tenta novamente.'],
              ]}
            />
            <p>
              Quando o pagamento é aceite pelo motor mas fica pendente de autorização, a resposta é
              201/200 com <code className="font-mono text-xs text-ink">status: &quot;pending&quot;</code>.
              Um 402 significa falha definitiva, sem cobrança emitida.
            </p>
          </Section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-8">
            <p className="text-sm text-muted-foreground">Pronto para começar?</p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={isAuthed ? '/app/desenvolvedores' : '/criar-conta'}
                className={cn(buttonVariants(), 'h-10 gap-1.5 rounded-lg px-4')}
              >
                {isAuthed ? 'Ver as minhas chaves' : 'Criar conta e gerar chave'}
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
