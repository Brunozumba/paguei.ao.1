import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const displayFont = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-bricolage',
  display: 'swap',
})

const bodyFont = DM_Sans({
  subsets: ['latin'],
  variable: '--font-dm-sans',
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
    default: 'Paguei — pagamentos digitais para Angola',
    template: '%s · Paguei',
  },
  description:
    'O Paguei é a carteira digital angolana para transferir, cobrar com links de pagamento e receber em segundos. Carrega com Multicaixa Express ou referência bancária.',
  applicationName: 'Paguei',
  generator: 'v0.app',
  keywords: ['Paguei', 'pagamentos', 'Angola', 'carteira digital', 'transferências', 'links de pagamento', 'Kwanza'],
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/icon.svg',
  },
  openGraph: {
    type: 'website',
    locale: 'pt_AO',
    siteName: 'Paguei',
    title: 'Paguei — pago feito, vida a andar',
    description:
      'Transfere, cobra e recebe em segundos com o teu @paguei. Uma carteira digital feita para Angola.',
    images: [
      {
        url: '/images/paguei-cover.png',
        width: 1024,
        height: 1280,
        alt: 'Empreendedora angolana na sua loja de tecidos a usar o telemóvel.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Paguei — pago feito, vida a andar',
    description:
      'Transfere, cobra e recebe em segundos com o teu @paguei. Uma carteira digital feita para Angola.',
    images: ['/images/paguei-cover.png'],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  userScalable: true,
  colorScheme: 'light',
  themeColor: '#f3eee4',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-AO" className="bg-background">
      <body
        className={`${bodyFont.variable} ${displayFont.variable} bg-background font-sans text-foreground antialiased`}
      >
        {children}
        <Toaster position="top-center" theme="light" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
