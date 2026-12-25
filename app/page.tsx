import { Hero } from '@/components/landing/hero'
import { FinalCta, HowItWorks, SiteFooter, UseCases } from '@/components/landing/sections'
import { SiteHeader } from '@/components/site-header'

export default function HomePage() {
  return (
    <div className="min-h-svh bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <HowItWorks />
        <UseCases />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  )
}
