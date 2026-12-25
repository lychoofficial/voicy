'use client'

import { useRouter } from 'next/navigation'
import { CalendarDays, Inbox, LayoutDashboard, Settings, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AppShell, type NavItem } from '@/components/voicy/app-shell'
import { AccessDenied, LoadingScreen } from '@/components/voicy/ui'
import { useRoleGuard } from '@/hooks/use-role-guard'
import { companyById, pendingRequestsOf, unreadOf } from '@/lib/queries'
import { useVoicy } from '@/lib/store'

export default function CompanyAdminLayout({ children }: { children: React.ReactNode }) {
  const { authorized, ready, user } = useRoleGuard(['admin'])
  const { db, logout } = useVoicy()
  const router = useRouter()

  if (!ready) return <LoadingScreen />
  if (!user || !authorized || user.role !== 'admin') {
    return <LoadingScreen label="Checking your access" />
  }

  const company = companyById(db, user.companyId)
  if (!company) {
    return (
      <AccessDenied
        title="No company assigned yet"
        description="Your admin account is not linked to a company. A platform admin can assign one, then you can sign in again."
        action={
          <Button
            onClick={() => {
              logout()
              router.replace('/login')
            }}
          >
            Sign in with another account
          </Button>
        }
      />
    )
  }

  if (!company.active) {
    return (
      <AccessDenied
        title={`${company.name} is deactivated`}
        description="This company workspace has been switched off by the Voicy platform team. Your bookings and settings are kept, but the workspace is read-only until it is reactivated."
        action={
          <Button
            onClick={() => {
              logout()
              router.replace('/login')
            }}
          >
            Sign out
          </Button>
        }
      />
    )
  }

  const unread = unreadOf(db, company.id).length
  const pending = pendingRequestsOf(db, company.id)

  const nav: NavItem[] = [
    { href: '/app', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/app/appointments', label: 'Appointments', icon: CalendarDays, badge: pending.pendingAppointments.length },
    { href: '/app/inbox', label: 'Inbox', icon: Inbox, badge: unread },
    { href: '/app/profile', label: 'Profile', icon: UserRound },
    { href: '/app/settings', label: 'Settings', icon: Settings },
  ]

  return (
    <AppShell
      nav={nav}
      root="/app"
      user={user}
      roleLabel="Company admin"
      workspaceName={company.name}
      workspaceMeta={company.kind === 'clinic' ? 'Clinic workspace' : 'Salon workspace'}
    >
      {children}
    </AppShell>
  )
}
