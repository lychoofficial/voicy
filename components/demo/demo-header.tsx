'use client'

import Link from 'next/link'
import { ArrowLeft, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { VoicyLogo } from '@/components/voicy/brand'
import { Pill } from '@/components/voicy/ui'
import { useVoicy } from '@/lib/store'

const ROLE_HOME = { 'platform-admin': '/platform', admin: '/app', customer: '/demo' } as const

export function DemoHeader() {
  const { ready, user, logout } = useVoicy()

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-5 sm:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <VoicyLogo href="/" />
          <span className="hidden sm:inline-flex">
            <Pill tone="terracotta">Customer demo</Pill>
          </span>
        </div>
        <div className="flex items-center gap-2">
          {!ready ? null : user ? (
            <>
              <span className="hidden max-w-[12rem] truncate text-xs text-muted-foreground sm:inline">
                Signed in as {user.name}
              </span>
              {user.role === 'customer' ? (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    logout()
                    toast.success('Signed out')
                  }}
                >
                  <LogOut aria-hidden />
                  Sign out
                </Button>
              ) : (
                <Button variant="outline" size="sm" render={<Link href={ROLE_HOME[user.role]} />}>
                  Open workspace
                </Button>
              )}
            </>
          ) : (
            <Link
              href="/login"
              className="px-2 text-sm font-medium text-foreground underline-offset-4 hover:underline"
            >
              Sign in
            </Link>
          )}
          <Link
            href="/"
            className="hidden items-center gap-1.5 px-2 text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Website
          </Link>
        </div>
      </div>
    </header>
  )
}
