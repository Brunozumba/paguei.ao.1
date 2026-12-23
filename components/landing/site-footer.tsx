import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

const COLUMNS = [
  {
    title: 'Produto',
    links: [
      { href: '#sem-burocracia', label: 'Sem burocracia' },
      { href: '#formas-de-pagar', label: 'Formas de pagar' },
      { href: '#como-funciona', label: 'Como funciona' },
      { href: '#vantagens', label: 'Vantagens' },
    ],
  },
  {
    title: 'Developers',
    links: [
      { href: '/docs', label: 'Documentação' },
      { href: '/docs#webhooks', label: 'Webhooks' },
      { href: '/docs#mcp', label: 'Servidor MCP' },
    ],
  },
  {
    title: 'Conta',
    links: [
      { href: '/entrar', label: 'Entrar' },
      { href: '/criar-conta', label: 'Criar conta' },
      { href: '/app', label: 'Painel' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Pagamentos simples em Kwanzas. Multicaixa Express, referência bancária e link de
              pagamento — sem empresa e sem burocracia.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="label-mono text-muted-foreground">{column.title}</p>
              <ul className="mt-3 flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="rounded text-sm text-ink transition-colors hover:text-brand focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Paguei. Pagamentos processados via MoMenu.</p>
          <p className="font-mono">Angola · AOA · Kwanza</p>
        </div>
      </div>
    </footer>
  )
}
