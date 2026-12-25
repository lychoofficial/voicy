'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo } from 'react'
import {
  ArrowRight,
  Building2,
  CalendarDays,
  Inbox,
  MessageSquareText,
  Sparkles,
  UserRoundCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import { StatCard } from '@/components/voicy/stat-card'
import {
  ActivityFeed,
  AppointmentStatusPill,
  EmptyState,
  PageHeader,
  Pill,
  SectionCard,
} from '@/components/voicy/ui'
import { formatDateMedium, formatTime, relativeTime, todayKey } from '@/lib/date'
import {
  activityOf,
  appointmentsOf,
  companyById,
  companyStats,
  handoffsOf,
  platformStats,
  scheduleSort,
  todayAppointmentsOf,
  unreadOf,
} from '@/lib/queries'
import { useVoicy } from '@/lib/store'

export default function PlatformOverviewPage() {
  const { db } = useVoicy()
  const { scopedCompanyId, setScopeId } = usePlatformScope()
  const router = useRouter()

  const company = companyById(db, scopedCompanyId)
  const stats = platformStats(db)
  const scoped = company ? companyStats(db, company.id) : null

  const companyNames = useMemo(() => {
    const map: Record<string, string> = {}
    for (const item of db.companies) map[item.id] = item.name
    return map
  }, [db.companies])

  const recent = activityOf(db, company?.id ?? null, 7)
  const handoffs = handoffsOf(db, company?.id).slice(0, 4)
  const pendingBookings = useMemo(() => {
    const today = todayKey()
    const source = company ? appointmentsOf(db, company.id) : db.appointments
    return source
      .filter((appointment) => appointment.status === 'pending' && appointment.date >= today)
      .sort(scheduleSort)
      .slice(0, 4)
  }, [db, company])

  const upcoming = useMemo(() => {
    if (!company) return []
    const today = todayKey()
    return appointmentsOf(db, company.id)
      .filter(
        (appointment) =>
          appointment.date >= today && (appointment.status === 'confirmed' || appointment.status === 'pending'),
      )
      .sort(scheduleSort)
      .slice(0, 5)
  }, [db, company])

  const openItem = (path: string, companyId: string, param: string, id: string) => {
    // Records can belong to a company outside the current scope; follow the record so the target opens.
    if (scopedCompanyId !== companyId) setScopeId(companyId)
    router.push(`${path}?${param}=${id}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={company ? 'Company scope' : 'Platform-wide view'}
        title={company ? company.name : 'Overview'}
        description={
          company
            ? `${company.kind === 'clinic' ? 'Clinic' : 'Salon'} · ${company.address || 'No address on file'} · ${company.active ? 'Active' : 'Deactivated'}. Every figure below is limited to this company.`
            : 'Everything happening across every company on Voicy. Use the company switcher in the sidebar to narrow the whole console to one company.'
        }
        actions={
          company ? (
            <>
              <Button variant="outline" size="lg" render={<Link href="/platform/companies" />}>
                All companies
              </Button>
              <Button size="lg" render={<Link href={`/platform/companies/${company.id}`} />}>
                Company record
                <ArrowRight aria-hidden />
              </Button>
            </>
          ) : (
            <Button size="lg" render={<Link href="/platform/companies" />}>
              <Building2 aria-hidden />
              Manage companies
            </Button>
          )
        }
      />

      {company && scoped ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={CalendarDays}
            label="Today’s appointments"
            value={todayAppointmentsOf(db, company.id).length}
            sub={`${scoped.upcoming} upcoming in total`}
          />
          <StatCard
            icon={Inbox}
            label="Unread messages"
            value={unreadOf(db, company.id).length}
            sub={`${scoped.openConversations} open conversations`}
          />
          <StatCard
            icon={UserRoundCheck}
            label="Handoffs waiting"
            value={scoped.handoffs}
            sub="Conversations paused for a person"
          />
          <StatCard
            icon={Sparkles}
            label="Active agents"
            value={scoped.activeAgents}
            sub={`${scoped.activeChannels} of ${scoped.channels} channels active`}
          />
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            icon={Building2}
            label="Companies"
            value={stats.companies}
            sub={`${stats.activeCompanies} active · ${stats.companies - stats.activeCompanies} deactivated`}
            href="/platform/companies"
            linkLabel="View companies"
          />
          <StatCard
            icon={Sparkles}
            label="Active agents"
            value={stats.activeAgents}
            sub={`${stats.draftAgents} agent${stats.draftAgents === 1 ? '' : 's'} with unpublished drafts`}
            href="/platform/agents"
            linkLabel="Review agents"
          />
          <StatCard
            icon={MessageSquareText}
            label="Conversations"
            value={stats.conversations}
            sub={`${stats.openConversations} open · ${stats.unread} unread · ${stats.handoffs} handoff${stats.handoffs === 1 ? '' : 's'}`}
            href="/platform/inbox"
            linkLabel="Open inbox"
          />
          <StatCard
            icon={CalendarDays}
            label="Appointments"
            value={stats.appointments}
            sub={`${stats.todayAppointments} on the calendar today`}
            href="/platform/appointments"
            linkLabel="View all bookings"
          />
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)]">
        {company ? (
          <SectionCard
            title="Upcoming appointments"
            description={`Next confirmed and pending bookings for ${company.name}.`}
            actions={
              <Button variant="ghost" size="sm" render={<Link href="/platform/appointments" />}>
                All appointments
                <ArrowRight aria-hidden />
              </Button>
            }
            bodyClassName="p-2 sm:p-3"
          >
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming appointments"
                description="Bookings made through Voicy, the demo or the company’s staff will appear here."
              />
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {upcoming.map((appointment) => (
                  <li
                    key={appointment.id}
                    className="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3 px-2.5 py-2.5 sm:grid-cols-[8rem_minmax(0,1.2fr)_minmax(0,1fr)_auto]"
                  >
                    <span className="font-mono text-[11px] leading-tight text-muted-foreground">
                      {formatTime(appointment.time)}
                      <span className="mt-0.5 block">{formatDateMedium(appointment.date)}</span>
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{appointment.customerName}</span>
                      <span className="block truncate text-xs text-muted-foreground">{appointment.serviceName}</span>
                    </span>
                    <span className="hidden text-xs text-muted-foreground sm:block">
                      {appointment.channel === 'voice'
                        ? 'Voice call'
                        : appointment.channel === 'whatsapp'
                          ? 'WhatsApp'
                          : appointment.source === 'staff'
                            ? 'Added by staff'
                            : 'In person'}
                    </span>
                    <AppointmentStatusPill status={appointment.status} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        ) : (
          <SectionCard
            title="Companies at a glance"
            description="Live counts pulled from the same records each company workspace uses."
            actions={
              <Button variant="ghost" size="sm" render={<Link href="/platform/companies" />}>
                All companies
                <ArrowRight aria-hidden />
              </Button>
            }
            bodyClassName="p-0 sm:p-0"
          >
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4 sm:pl-5">Company</TableHead>
                    <TableHead>Admins</TableHead>
                    <TableHead>Agent</TableHead>
                    <TableHead>Channels</TableHead>
                    <TableHead>Appointments</TableHead>
                    <TableHead className="pr-4 sm:pr-5">Open chats</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {db.companies.map((item) => {
                    const itemStats = companyStats(db, item.id)
                    const agent = db.agents.find((a) => a.companyId === item.id)
                    return (
                      <TableRow key={item.id}>
                        <TableCell className="pl-4 sm:pl-5">
                          <Link href={`/platform/companies/${item.id}`} className="group inline-flex flex-col">
                            <span className="text-sm font-medium group-hover:underline">{item.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {item.kind === 'clinic' ? 'Clinic' : 'Salon'} · {item.active ? 'Active' : 'Deactivated'}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="tabular-nums">{itemStats.admins}</TableCell>
                        <TableCell>
                          {!agent || agent.publishedVersion === null ? (
                            <Pill tone="terracotta">Not published</Pill>
                          ) : agent.status === 'draft' ? (
                            <Pill tone="terracotta">Draft changes</Pill>
                          ) : (
                            <Pill tone="forest">Published v{agent.publishedVersion}</Pill>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {itemStats.activeChannels}/{itemStats.channels} active
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {itemStats.appointments}
                          <span className="ml-1 text-xs text-muted-foreground">({itemStats.upcoming} upcoming)</span>
                        </TableCell>
                        <TableCell className="pr-4 sm:pr-5">
                          <span className="tabular-nums">{itemStats.openConversations}</span>
                          {itemStats.unread > 0 && (
                            <span className="ml-1.5 text-xs text-terracotta">{itemStats.unread} unread</span>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>
          </SectionCard>
        )}

        <SectionCard
          title="Recent activity"
          description={company ? `Latest changes for ${company.name}.` : 'Across every company.'}
          bodyClassName="px-4 py-4 sm:px-5 sm:py-4"
        >
          <ActivityFeed items={recent} showCompany={!company} companyNames={companyNames} />
        </SectionCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard
          title="Handoffs waiting"
          description="Conversations Voicy paused for a person."
          actions={
            <Button variant="ghost" size="sm" render={<Link href="/platform/inbox" />}>
              Open inbox
              <ArrowRight aria-hidden />
            </Button>
          }
        >
          {handoffs.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">No handoffs waiting right now.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {handoffs.map((conversation) => (
                <li key={conversation.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
                      <span className="truncate">{conversation.customerName}</span>
                      <Pill tone="terracotta">Handoff</Pill>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {companyNames[conversation.companyId]} · {conversation.channel === 'voice' ? 'Voice' : 'WhatsApp'}{' '}
                      · {relativeTime(conversation.lastMessageAt)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openItem('/platform/inbox', conversation.companyId, 'conversation', conversation.id)}
                  >
                    Open
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Pending bookings"
          description="Requests waiting for a company admin to confirm."
          actions={
            <Button variant="ghost" size="sm" render={<Link href="/platform/appointments" />}>
              All appointments
              <ArrowRight aria-hidden />
            </Button>
          }
        >
          {pendingBookings.length === 0 ? (
            <p className="py-3 text-sm text-muted-foreground">No pending bookings right now.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {pendingBookings.map((appointment) => (
                <li key={appointment.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {appointment.customerName}
                      <span className="font-normal text-muted-foreground"> · {appointment.serviceName}</span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {companyNames[appointment.companyId]} · {formatDateMedium(appointment.date)} at{' '}
                      {formatTime(appointment.time)}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openItem('/platform/appointments', appointment.companyId, 'appointment', appointment.id)}
                  >
                    Open
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  )
}
