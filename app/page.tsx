import type { Metadata } from 'next'
import { CtaSection } from '@/components/landing/cta-section'
import { FeaturesBento } from '@/components/landing/features-bento'
import { Hero } from '@/components/landing/hero'
import { HowItWorks } from '@/components/landing/how-it-works'
import { MarqueeBand } from '@/components/landing/marquee-band'
import { SiteFooter } from '@/components/landing/site-footer'
import { SiteHeader } from '@/components/landing/site-header'
import { UseCases } from '@/components/landing/use-cases'
import { getOptionalSession } from '@/lib/paguei/account'

export const metadata: Metadata = {
  title: { absolute: 'Paguei — pagamentos digitais para Angola' },
}

export default async function LandingPage() {
  const session = await getOptionalSession().catch(() => null)
  const isAuthed = Boolean(session?.user)

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader isAuthed={isAuthed} />
      <main>
        <Hero />
        <MarqueeBand />
        <HowItWorks />
        <FeaturesBento />
        <UseCases />
        <CtaSection isAuthed={isAuthed} />
      </main>
      <SiteFooter />
    </div>
  )
}
