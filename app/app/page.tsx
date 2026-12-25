'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Inbox,
  UserRoundCheck,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AppointmentDetail } from '@/components/voicy/appointment-detail'
import { initialsOf } from '@/components/voicy/app-shell'
import { ChannelIcon } from '@/components/voicy/conversation-ui'
import {
  ActivityFeed,
  AppointmentStatusPill,
  EmptyState,
  PageHeader,
  Pill,
  SectionCard,
} from '@/components/voicy/ui'
import { dateKey, formatDateLong, formatTime, relativeDay, todayKey } from '@/lib/date'
import {
  activityOf,
  companyById,
  pendingRequestsOf,
  todayAppointmentsOf,
  unreadOf,
  upcomingAppointmentsOf,
} from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { Appointment } from '@/lib/types'
import { cn } from '@/lib/utils'

function greetingFor(date: Date) {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  href,
  linkLabel,
}: {
  icon: LucideIcon
  label: string
  value: number
  sub: string
  href: string
  linkLabel: string
}) {
  return (
    <section className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(36,38,34,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-[1.85rem] leading-none font-semibold tracking-[-0.04em] tabular-nums">{value}</p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-primary">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-2.5 line-clamp-1 text-xs text-muted-foreground">{sub}</p>
      <Link
        href={href}
        className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
      >
        {linkLabel}
        <ArrowRight className="size-3" aria-hidden />
      </Link>
    </section>
  )
}

export default function AdminDashboardPage() {
  const { db, user, setAppointmentStatus } = useVoicy()
  const [range, setRange] = useState<'today' | 'upcoming'>('today')
  const [detailId, setDetailId] = useState<string | null>(null)

  const companyId = user?.companyId ?? ''
  const company = companyById(db, companyId)

  const data = useMemo(() => {
    const todayList = todayAppointmentsOf(db, companyId)
    const upcomingAfterToday = upcomingAppointmentsOf(db, companyId).filter((a) => a.date > todayKey())
    const unread = unreadOf(db, companyId)
    const attention = pendingRequestsOf(db, companyId)
    const recent = activityOf(db, companyId, 6)
    const now = new Date()
    const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
    const nextUp = todayList.find((a) => a.time >= nowTime) ?? null
    return { todayList, upcomingAfterToday, unread, attention, recent, nextUp }
  }, [db, companyId])

  if (!user || !company) return null

  const detail = detailId ? db.appointments.find((a) => a.id === detailId) ?? null : null
  const schedule = range === 'today' ? data.todayList : data.upcomingAfterToday.slice(0, 8)
  const firstName = user.name.split(' ')[0]
  const today = new Date()

  const confirmPending = (appointment: Appointment) => {
    const result = setAppointmentStatus(appointment.id, 'confirmed')
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(`${appointment.customerName}’s booking is confirmed`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={formatDateLong(dateKey(today))}
        title={`${greetingFor(today)}, ${firstName}`}
        description={`Here is what is happening at ${company.name} today.`}
        actions={
          <>
            <Button variant="outline" size="lg" render={<Link href="/app/inbox" />}>
              <Inbox aria-hidden />
              Open inbox
            </Button>
            <Button size="lg" render={<Link href="/app/appointments" />}>
              <CalendarDays aria-hidden />
              Appointments
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          icon={CalendarDays}
          label="Today’s appointments"
          value={data.todayList.length}
          sub={
            data.nextUp
              ? `Next at ${formatTime(data.nextUp.time)} · ${data.nextUp.customerName}`
              : data.todayList.length
                ? 'No more appointments left today'
                : 'Nothing booked for today'
          }
          href="/app/appointments"
          linkLabel="View schedule"
        />
        <StatCard
          icon={Inbox}
          label="Unread messages"
          value={data.unread.length}
          sub={data.unread.length ? `Latest from ${data.unread[0].customerName}` : 'Your inbox is clear'}
          href="/app/inbox"
          linkLabel="Open inbox"
        />
        <StatCard
          icon={UserRoundCheck}
          label="Pending requests"
          value={data.attention.total}
          sub={`${data.attention.pendingAppointments.length} awaiting confirmation · ${data.attention.handoffs.length} handoff${data.attention.handoffs.length === 1 ? '' : 's'}`}
          href="/app/appointments"
          linkLabel="Review requests"
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,0.7fr)]">
        <SectionCard
          title="Schedule"
          description={range === 'today' ? 'Everything on the calendar for today.' : 'The next bookings after today.'}
          actions={
            <div className="inline-flex rounded-lg bg-muted p-0.5" role="group" aria-label="Schedule range">
              {(['today', 'upcoming'] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={range === option}
                  onClick={() => setRange(option)}
                  className={cn(
                    'rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                    range === option ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {option === 'today' ? 'Today' : 'Upcoming'}
                </button>
              ))}
            </div>
          }
          bodyClassName="p-2 sm:p-3"
        >
          {schedule.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title={range === 'today' ? 'No appointments today' : 'Nothing booked after today'}
              description="Bookings made by Voicy, the customer demo, or your staff will show up here."
              action={
                <Button variant="outline" render={<Link href="/app/appointments" />}>
                  Manage appointments
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col">
              {schedule.map((appointment) => (
                <li key={appointment.id}>
                  <button
                    type="button"
                    onClick={() => setDetailId(appointment.id)}
                    className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-muted"
                  >
                    <span className="w-[4.6rem] shrink-0 font-mono text-[11px] leading-tight text-muted-foreground">
                      {formatTime(appointment.time)}
                      <span className="mt-0.5 block text-[10px]">
                        {range === 'today' ? `${appointment.durationMin} min` : relativeDay(appointment.date)}
                      </span>
                    </span>
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-forest-soft text-[10px] font-semibold text-primary">
                      {initialsOf(appointment.customerName)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{appointment.customerName}</span>
                      <span className="block truncate text-xs text-muted-foreground">{appointment.serviceName}</span>
                    </span>
                    {(appointment.channel === 'voice' || appointment.channel === 'whatsapp') && (
                      <ChannelIcon channel={appointment.channel} className="hidden size-3.5 shrink-0 text-muted-foreground sm:block" />
                    )}
                    <AppointmentStatusPill status={appointment.status} />
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <div className="flex flex-col gap-5">
          <SectionCard
            title="Needs attention"
            description="Pending bookings and conversations waiting for a person."
            bodyClassName="p-4 sm:p-5"
          >
            {data.attention.total === 0 ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="flex size-5 items-center justify-center rounded-full bg-forest-soft text-primary">
                  <Check className="size-3" aria-hidden />
                </span>
                You are all caught up.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {data.attention.pendingAppointments.slice(0, 3).map((appointment) => (
                  <div key={appointment.id} className="flex items-center gap-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{appointment.customerName}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {appointment.serviceName} · {relativeDay(appointment.date)}, {formatTime(appointment.time)}
                      </p>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => confirmPending(appointment)}>
                      Confirm
                    </Button>
                  </div>
                ))}
                {data.attention.handoffs.slice(0, 3).map((conversation) => (
                  <div key={conversation.id} className="flex items-center gap-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <span className="truncate">{conversation.customerName}</span>
                        <Pill tone="terracotta">Handoff</Pill>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {conversation.channel === 'voice' ? 'Caller' : 'Customer'} waiting for a person
                      </p>
                    </div>
                    <Button size="sm" variant="outline" render={<Link href={`/app/inbox?conversation=${conversation.id}`} />}>
                      Open
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard title="Recent activity" description="The latest changes across your workspace." bodyClassName="px-4 py-4 sm:px-5 sm:py-4">
            <ActivityFeed items={data.recent} />
          </SectionCard>
        </div>
      </div>

      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetailId(null)}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
          {detail && (
            <>
              <SheetHeader className="border-b border-line p-5 pr-12">
                <SheetTitle className="text-lg tracking-[-0.02em]">{detail.customerName}</SheetTitle>
                <SheetDescription className="flex flex-wrap items-center gap-2">
                  <AppointmentStatusPill status={detail.status} />
                  <span>
                    {detail.serviceName} · {relativeDay(detail.date)}, {formatTime(detail.time)}
                  </span>
                </SheetDescription>
              </SheetHeader>
              <div className="scrollbar-thin flex-1 overflow-y-auto p-5">
                <AppointmentDetail appointment={detail} db={db} />
              </div>
              <div className="border-t border-line p-4">
                <Button variant="outline" className="w-full" render={<Link href="/app/appointments" />}>
                  Manage in appointments
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
