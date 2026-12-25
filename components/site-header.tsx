'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { VoicyLogo } from '@/components/voicy/brand'
import { useVoicy } from '@/lib/store'

const ROLE_HOME = { 'platform-admin': '/platform', admin: '/app', customer: '/demo' } as const

export function SiteHeader({ solid = false }: { solid?: boolean }) {
  const { user, ready } = useVoicy()
  const home = user ? ROLE_HOME[user.role] : null

  return (
    <header className={solid ? 'border-b border-border bg-background' : 'sticky top-0 z-40 border-b border-border/80 bg-background'}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8">
        <VoicyLogo href="/" />
        <nav aria-label="Primary" className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
          <Link href="/#product" className="transition-colors hover:text-foreground">
            Product
          </Link>
          <Link href="/#how-it-works" className="transition-colors hover:text-foreground">
            How It Works
          </Link>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          {ready && home ? (
            <Button variant="ghost" className="h-9 px-3" render={<Link href={home} />}>
              Open workspace
            </Button>
          ) : (
            <Link href="/login" className="px-2 text-sm font-medium text-foreground underline-offset-4 hover:underline">
              Sign In
            </Link>
          )}
          <Button className="h-9 rounded-full px-4" render={<Link href="/demo" />}>
            Try demo
            <ArrowRight className="size-4" aria-hidden />
          </Button>
        </div>
      </div>
    </header>
  )
}
