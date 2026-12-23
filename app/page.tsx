import type { Metadata } from 'next'
import { CtaSection } from '@/components/landing/cta-section'
import { FeaturesBento } from '@/components/landing/features-bento'
import { ForDevelopers } from '@/components/landing/for-developers'
import { ForWho } from '@/components/landing/for-who'
import { Hero } from '@/components/landing/hero'
import { HowItWorks } from '@/components/landing/how-it-works'
import { MarqueeBand } from '@/components/landing/marquee-band'
import { NoBureaucracy } from '@/components/landing/no-bureaucracy'
import { PaymentMethods } from '@/components/landing/payment-methods'
import { SiteFooter } from '@/components/landing/site-footer'
import { SiteHeader } from '@/components/landing/site-header'

export const metadata: Metadata = {
  title: { absolute: 'Paguei — Recebe pagamentos em Kwanzas em 2 minutos' },
  description:
    'Recebe pagamentos por Multicaixa Express ou referência bancária sem empresa e sem burocracia. Basta conta bancária, IBAN e BI ou NIF válido.',
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <MarqueeBand />
        <NoBureaucracy />
        <PaymentMethods />
        <HowItWorks />
        <FeaturesBento />
        <ForWho />
        <ForDevelopers />
        <CtaSection />
      </main>
      <SiteFooter />
    </div>
  )
}
