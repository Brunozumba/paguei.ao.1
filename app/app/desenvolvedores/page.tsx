import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, Radio, Terminal } from 'lucide-react'
import {
  ApiKeyCard,
  CreateApiKeyForm,
  type ApiKeyView,
} from '@/components/pay/api-keys'
import { CopyButton } from '@/components/pay/copy-button'
import { IntegrationSnippets } from '@/components/pay/integration-snippets'
import { requireAccount } from '@/lib/pay/account'
import { getBaseUrl } from '@/lib/pay/url'

export const metadata: Metadata = {
  title: 'Chaves & API',
}

export default async function DeveloperKeysPage() {
  const [account, baseUrl] = await Promise.all([requireAccount(), getBaseUrl()])

  const keys: ApiKeyView[] = account.keys.map((key) => ({
    id: key.id,
    name: key.name,
    secretKey: key.secretKey,
    publishableKey: key.publishableKey,
    lastFour: key.lastFour,
    status: key.status,
    createdAt: key.createdAt.toISOString(),
    lastUsedAt: key.lastUsedAt ? key.lastUsedAt.toISOString() : null,
  }))
  const activeCount = keys.filter((key) => key.status === 'active').length

  return (
    <div className="flex flex-col gap-7">
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">Chaves de API</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              A tua chave <code className="font-mono text-xs">sk_live_…</code> é gerada
              automaticamente quando crias a conta. Usa-a apenas no teu servidor, no header{' '}
              <code className="font-mono text-xs">Authorization: Bearer</code>.
            </p>
          </div>
          <span className="font-mono text-xs text-muted-foreground">{keys.length} de 10 chaves</span>
        </div>

        <div className="grid gap-3 xl:grid-cols-2">
          {keys.map((key) => (
            <ApiKeyCard
              key={key.id}
              apiKey={key}
              canRevoke={key.status === 'active' && activeCount > 1}
            />
          ))}
        </div>

        <div className="panel p-4">
          <p className="mb-2 text-sm font-medium text-ink">Criar outra chave</p>
          <CreateApiKeyForm />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="panel p-5 sm:p-6">
          <h2 className="font-display text-xl font-extrabold tracking-[-0.03em] text-ink">Formas de integrar</h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            API REST, MCP para agentes, checkout alojado e checkout embutido por iframe. Escolhe o
            separador para copiar o código.
          </p>
          <div className="mt-4">
            <IntegrationSnippets baseUrl={baseUrl} />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="panel p-5">
            <p className="label-mono text-muted-foreground">Endpoint base</p>
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-2">
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink">{baseUrl}</code>
              <CopyButton value={baseUrl} ariaLabel="Copiar endpoint base" className="size-7" />
            </div>
          </div>

          <div className="panel p-5">
            <p className="flex items-center gap-2 text-sm font-semibold text-ink">
              <Radio className="size-4 text-brand" />
              MCP para agentes
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              Liga agentes de IA ao teu comerciante com o endpoint MCP (Streamable HTTP).
            </p>
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-border bg-background/70 px-3 py-2">
              <code className="min-w-0 flex-1 truncate font-mono text-xs text-ink">
                {baseUrl}/api/mcp
              </code>
              <CopyButton value={`${baseUrl}/api/mcp`} ariaLabel="Copiar endpoint MCP" className="size-7" />
            </div>
            <Link
              href="/docs#mcp"
              target="_blank"
              className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-ink underline decoration-border decoration-2 underline-offset-4 hover:decoration-ink"
            >
              Ver ferramentas MCP
              <ArrowUpRight className="size-4" />
            </Link>
          </div>

          <div className="panel-dark p-5">
            <p className="flex items-center gap-2 font-display text-base font-extrabold text-paper">
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-sun text-ink">
                <Terminal className="size-4" />
              </span>
              Próximo passo
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-paper/65">
              Configura um endpoint de webhook para seres notificado assim que um pagamento é
              confirmado.
            </p>
            <Link
              href="/app/desenvolvedores/webhooks"
              className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-full bg-sun px-4 text-sm font-bold text-ink shadow-[0_3px_0_0_rgba(0,0,0,0.35)] transition-all hover:bg-sun active:translate-y-[2px] active:shadow-none focus-visible:ring-3 focus-visible:ring-paper/40 focus-visible:outline-none"
            >
              Configurar webhooks
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
