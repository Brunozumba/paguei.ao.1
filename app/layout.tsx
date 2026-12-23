import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Geist, Geist_Mono } from 'next/font/google'
import './globals.css'

const sansFont = Geist({
  subsets: ['latin'],
  variable: '--font-geist-sans',
  display: 'swap',
})

const monoFont = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
})

const displayFont = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  display: 'swap',
})

export const metadata: Metadata = {
  metadataBase: process.env.V0_RUNTIME_URL
    ? new URL(
        process.env.V0_RUNTIME_URL.startsWith('http')
          ? process.env.V0_RUNTIME_URL
          : `https://${process.env.V0_RUNTIME_URL}`,
      )
    : undefined,
  title: {
    default: 'Paguei — Recebe pagamentos em Kwanzas em 2 minutos',
    template: '%s · Paguei',
  },
  description:
    'Recebe pagamentos por Multicaixa Express ou referência bancária sem empresa e sem burocracia. Em 2 minutos ficas pronto: basta conta bancária, IBAN e BI ou NIF válido. O dinheiro entra direto na tua conta.',
  applicationName: 'Paguei',
  generator: 'v0.app',
  keywords: [
    'Paguei',
    'receber pagamentos Angola',
    'Multicaixa Express',
    'referência bancária',
    'link de pagamento',
    'Kwanza',
    'AOA',
  ],
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/icon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_AO',
    siteName: 'Paguei',
    title: 'Paguei — Recebe pagamentos em Kwanzas em 2 minutos',
    description:
      'Sem empresa e sem burocracia: conta bancária, IBAN e BI ou NIF válido e começa a receber por Multicaixa Express ou referência bancária.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Paguei — Recebe pagamentos em Kwanzas em 2 minutos',
    description:
      'Sem empresa e sem burocracia: conta bancária, IBAN e BI ou NIF válido e começa a receber por Multicaixa Express ou referência bancária.',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
  colorScheme: 'light',
  themeColor: '#fbf9f6',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-AO" className="bg-background">
      <body
        className={`${sansFont.variable} ${monoFont.variable} ${displayFont.variable} bg-background font-sans text-foreground antialiased`}
      >
        {children}
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
