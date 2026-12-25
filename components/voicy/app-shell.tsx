'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'
import { LogOut, Menu, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { useVoicy } from '@/lib/store'
import type { User } from '@/lib/types'
import { cn } from '@/lib/utils'
import { VoicyLogo } from './brand'

export type NavItem = {
  href: string
  label: string
  icon: LucideIcon
  badge?: number
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function NavLinks({
  nav,
  root,
  onNavigate,
}: {
  nav: NavItem[]
  root: string
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  return (
    <ul className="flex flex-col gap-0.5">
      {nav.map((item) => {
        const active = item.href === root ? pathname === root : pathname === item.href || pathname.startsWith(`${item.href}/`)
        const Icon = item.icon
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors',
                active
                  ? 'bg-primary font-medium text-primary-foreground'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="flex-1 truncate">{item.label}</span>
              {!!item.badge && item.badge > 0 && (
                <span
                  className={cn(
                    'inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold',
                    active ? 'bg-primary-foreground/15 text-primary-foreground' : 'bg-terracotta-soft text-terracotta',
                  )}
                >
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

export function AppShell({
  nav,
  root,
  user,
  roleLabel,
  workspaceName,
  workspaceMeta,
  sidebarExtra,
  children,
}: {
  nav: NavItem[]
  root: string
  user: User
  roleLabel: string
  workspaceName: string
  workspaceMeta?: string
  sidebarExtra?: ReactNode
  children: ReactNode
}) {
  const { logout } = useVoicy()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLogout = () => {
    logout()
    setMobileOpen(false)
    router.replace('/login')
  }

  const account = (
    <div className="flex items-center gap-2.5 rounded-lg border border-line bg-card px-2.5 py-2">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-forest-soft text-xs font-semibold text-primary">
        {initialsOf(user.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[0.8rem] font-medium">{user.name}</p>
        <p className="truncate text-[11px] text-muted-foreground">{roleLabel}</p>
      </div>
    </div>
  )

  const logoutLink = (
    <button
      type="button"
      onClick={handleLogout}
      className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-sm text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
    >
      <LogOut className="size-4 shrink-0" aria-hidden />
      Log out
    </button>
  )

  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[252px_minmax(0,1fr)]">
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-svh flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        <div className="px-4 pt-5 pb-4">
          <VoicyLogo href={root} />
          <div className="mt-3 rounded-lg bg-secondary/70 px-2.5 py-2">
            <p className="truncate text-[0.8rem] font-medium">{workspaceName}</p>
            {workspaceMeta && <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{workspaceMeta}</p>}
          </div>
        </div>
        {sidebarExtra && <div className="px-4 pb-3">{sidebarExtra}</div>}
        <nav aria-label="Workspace" className="scrollbar-thin flex-1 overflow-y-auto px-3 pt-1 pb-4">
          <NavLinks nav={nav} root={root} />
        </nav>
        <div className="border-t border-sidebar-border p-3">
          {account}
          <div className="mt-2">{logoutLink}</div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-2 border-b border-border bg-background/95 px-3 py-2.5 lg:hidden">
          <Button variant="ghost" size="icon" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu aria-hidden />
          </Button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{workspaceName}</p>
            {workspaceMeta && <p className="truncate text-[11px] text-muted-foreground">{workspaceMeta}</p>}
          </div>
          <VoicyLogo href={root} />
        </header>
        <main id="workspace-content" className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[280px] max-w-[86vw] gap-0 bg-sidebar p-0 sm:max-w-[300px]">
          <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
          <SheetDescription className="sr-only">Switch between workspace pages or log out.</SheetDescription>
          <div className="px-4 pt-5 pb-3">
            <VoicyLogo href={root} />
            <div className="mt-3 rounded-lg bg-secondary/70 px-2.5 py-2">
              <p className="truncate text-[0.8rem] font-medium">{workspaceName}</p>
              {workspaceMeta && <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{workspaceMeta}</p>}
            </div>
          </div>
          {sidebarExtra && <div className="px-4 pb-3">{sidebarExtra}</div>}
          <nav aria-label="Workspace" className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-4">
            <NavLinks nav={nav} root={root} onNavigate={() => setMobileOpen(false)} />
          </nav>
          <div className="border-t border-sidebar-border p-3">
            {account}
            <div className="mt-2">{logoutLink}</div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  )
}
