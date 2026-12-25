'use client'

import {
  BookOpenText,
  Building2,
  CalendarDays,
  Inbox,
  LayoutDashboard,
  PhoneCall,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react'
import { AppShell, type NavItem } from '@/components/voicy/app-shell'
import { CompanySwitcher, PlatformScopeProvider } from '@/components/voicy/platform-scope'
import { LoadingScreen } from '@/components/voicy/ui'
import { useRoleGuard } from '@/hooks/use-role-guard'
import { platformStats } from '@/lib/queries'
import { useVoicy } from '@/lib/store'

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const { authorized, ready, user } = useRoleGuard(['platform-admin'])
  const { db } = useVoicy()

  if (!ready) return <LoadingScreen />
  if (!user || !authorized || user.role !== 'platform-admin') {
    return <LoadingScreen label="Checking your access" />
  }

  const stats = platformStats(db)

  const nav: NavItem[] = [
    { href: '/platform', label: 'Overview', icon: LayoutDashboard },
    { href: '/platform/companies', label: 'Companies', icon: Building2 },
    { href: '/platform/users', label: 'Users', icon: Users },
    { href: '/platform/agents', label: 'AI Agents', icon: Sparkles, badge: stats.draftAgents },
    { href: '/platform/knowledge', label: 'Knowledge & Prompts', icon: BookOpenText },
    { href: '/platform/channels', label: 'Channels', icon: PhoneCall },
    { href: '/platform/appointments', label: 'Appointments', icon: CalendarDays },
    { href: '/platform/inbox', label: 'Inbox', icon: Inbox, badge: stats.handoffs + stats.unread },
    { href: '/platform/settings', label: 'Platform Settings', icon: Settings },
  ]

  return (
    <PlatformScopeProvider>
      <AppShell
        nav={nav}
        root="/platform"
        user={user}
        roleLabel="Platform admin"
        workspaceName="Voicy"
        workspaceMeta="Voicy platform operations"
        sidebarExtra={<CompanySwitcher />}
      >
        {children}
      </AppShell>
    </PlatformScopeProvider>
  )
}
