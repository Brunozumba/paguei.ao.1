import Link from 'next/link'
import { Logo } from '@/components/brand/logo'

const footerLinks = [
  { href: '#como-funciona', label: 'Como funciona' },
  { href: '#funcionalidades', label: 'Funcionalidades' },
  { href: '#para-quem', label: 'Para quem é' },
  { href: '/entrar', label: 'Entrar' },
  { href: '/criar-conta', label: 'Criar conta' },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-8 md:flex-row md:items-start md:justify-between">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-pretty text-muted-foreground">
              Pago feito, vida a andar. Pagamentos simples para quem vende e
              trabalha em Angola.
            </p>
          </div>

          <nav aria-label="Ligações do rodapé" className="flex flex-wrap gap-x-7 gap-y-3">
            {footerLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-sm font-medium text-ink/75 transition-colors hover:text-brand"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-10 border-t border-border pt-6">
          <p className="max-w-3xl text-xs leading-relaxed text-muted-foreground">
            <strong className="font-semibold text-ink/80">Pagamentos processados pela MoMenu.</strong>{' '}
            Pagamentos com Multicaixa Express ou referência bancária são
            confirmados pela MoMenu, que faz o split automaticamente: 2% para a
            MoMenu, 2% para o Paguei e o resto direto no IBAN do vendedor. O
            Paguei não guarda dinheiro nem dados bancários dos clientes.
          </p>
          <div className="mt-5 flex flex-col gap-2 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 Paguei · Feito para Angola</span>
            <span>Kz · Português · Multicaixa Express e referência bancária</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
