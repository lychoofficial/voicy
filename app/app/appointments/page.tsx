'use client'

import { useMemo, useState } from 'react'
import {
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  X,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import { NewAppointmentDialog, RescheduleDialog } from '@/components/app-admin/booking-dialogs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { APPOINTMENT_CHANNEL_LABEL, AppointmentDetail } from '@/components/voicy/appointment-detail'
import { MonthCalendar } from '@/components/voicy/booking'
import {
  AppointmentStatusPill,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchField,
  SectionCard,
} from '@/components/voicy/ui'
import { formatDateLong, formatDateMedium, formatTime, relativeDay, todayKey } from '@/lib/date'
import { agentOf, appointmentsOf, companyById, scheduleSort } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { Appointment, AppointmentStatus } from '@/lib/types'
import { STATUS_LABEL } from '@/lib/types'
import { cn } from '@/lib/utils'

type StatusFilter = 'all' | AppointmentStatus

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

function matchesSearch(appointment: Appointment, query: string) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return [appointment.customerName, appointment.customerPhone, appointment.serviceName, appointment.reference]
    .join(' ')
    .toLowerCase()
    .includes(q)
}

export default function AppointmentsPage() {
  const { db, user, setAppointmentStatus } = useVoicy()
  const companyId = user?.companyId ?? ''
  const company = companyById(db, companyId)

  const [view, setView] = useState<'calendar' | 'list'>('calendar')
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selectedDate, setSelectedDate] = useState(todayKey())
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dateFilter, setDateFilter] = useState('')
  const [detailId, setDetailId] = useState<string | null>(null)
  const [newOpen, setNewOpen] = useState(false)
  const [rescheduleId, setRescheduleId] = useState<string | null>(null)
  const [cancelId, setCancelId] = useState<string | null>(null)

  const all = useMemo(() => appointmentsOf(db, companyId).sort(scheduleSort), [db, companyId])

  const baseFiltered = useMemo(
    () =>
      all.filter(
        (appointment) =>
          (statusFilter === 'all' || appointment.status === statusFilter) && matchesSearch(appointment, search),
      ),
    [all, statusFilter, search],
  )

  const listFiltered = useMemo(
    () => baseFiltered.filter((appointment) => !dateFilter || appointment.date === dateFilter),
    [baseFiltered, dateFilter],
  )

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const appointment of baseFiltered) {
      if (appointment.status === 'cancelled') continue
      map[appointment.date] = (map[appointment.date] ?? 0) + 1
    }
    return map
  }, [baseFiltered])

  const dayList = useMemo(
    () => baseFiltered.filter((appointment) => appointment.date === selectedDate),
    [baseFiltered, selectedDate],
  )

  if (!company) return null

  const detail = detailId ? db.appointments.find((appointment) => appointment.id === detailId) ?? null : null
  const rescheduleTarget = rescheduleId
    ? db.appointments.find((appointment) => appointment.id === rescheduleId) ?? null
    : null
  const cancelTarget = cancelId ? db.appointments.find((appointment) => appointment.id === cancelId) ?? null : null

  const capacityInfo = agentOf(db, companyId)?.config.capacityPerSlot ?? db.platformSettings.defaultCapacityPerSlot

  const refreshDay = (date: string) => {
    const parsed = new Date(`${date}T00:00:00`)
    setSelectedDate(date)
    setCursor({ year: parsed.getFullYear(), month: parsed.getMonth() })
  }

  const confirmBooking = (appointment: Appointment) => {
    const result = setAppointmentStatus(appointment.id, 'confirmed')
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(`${appointment.customerName}’s booking is confirmed`)
  }

  const completeBooking = (appointment: Appointment) => {
    const result = setAppointmentStatus(appointment.id, 'completed')
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(`${appointment.customerName}’s visit is marked completed`)
  }

  const renderRow = (appointment: Appointment) => (
    <button
      key={appointment.id}
      type="button"
      onClick={() => setDetailId(appointment.id)}
      className="grid w-full grid-cols-[3.75rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 rounded-lg px-3 py-3 text-left transition-colors hover:bg-muted sm:grid-cols-[8.25rem_minmax(0,1.25fr)_minmax(0,1fr)_6.25rem_5rem_1rem] sm:items-center sm:gap-3"
    >
      <span className="font-mono text-[11px] leading-relaxed text-muted-foreground">
        {formatTime(appointment.time)}
        <span className="hidden sm:block">{formatDateMedium(appointment.date)}</span>
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{appointment.customerName}</span>
        <span className="block truncate text-xs text-muted-foreground sm:hidden">{appointment.serviceName}</span>
        <span className="hidden truncate text-xs text-muted-foreground sm:block">
          {appointment.customerPhone || 'No phone number'}
        </span>
      </span>
      <span className="hidden min-w-0 sm:block">
        <span className="block truncate text-sm">{appointment.serviceName}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {appointment.durationMin} min · {APPOINTMENT_CHANNEL_LABEL[appointment.channel]}
        </span>
      </span>
      <span className="hidden sm:block">
        <AppointmentStatusPill status={appointment.status} />
      </span>
      <span className="hidden font-mono text-[11px] text-muted-foreground sm:block">{appointment.reference}</span>
      <span className="flex items-center justify-end gap-1.5">
        <span className="sm:hidden">
          <AppointmentStatusPill status={appointment.status} />
        </span>
        <ChevronRight className="size-4 text-muted-foreground/60" aria-hidden />
      </span>
    </button>
  )

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Appointments"
        description="Bookings from Voicy, the customer demo and your front desk. Reschedule or cancel without double-booking a slot."
        actions={
          <Button size="lg" onClick={() => setNewOpen(true)}>
            <CalendarPlus aria-hidden />
            New appointment
          </Button>
        }
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit rounded-lg bg-muted p-0.5" role="group" aria-label="Appointments view">
          {(
            [
              { value: 'calendar', label: 'Calendar', icon: CalendarDays },
              { value: 'list', label: 'List', icon: CalendarClock },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={view === option.value}
              onClick={() => setView(option.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                view === option.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <option.icon className="size-3.5" aria-hidden />
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchField
            label="Search appointments"
            placeholder="Search name, service or reference"
            value={search}
            onChange={setSearch}
            className="w-full sm:w-64"
          />
          <Select
            items={STATUS_OPTIONS}
            value={statusFilter}
            onValueChange={(value) => setStatusFilter((value as StatusFilter) ?? 'all')}
          >
            <SelectTrigger className="w-[9.5rem] bg-card" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {view === 'list' && (
            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value)}
                className="h-8 w-[9.5rem] bg-card"
              />
              {dateFilter && (
                <Button variant="ghost" size="icon-sm" aria-label="Clear date filter" onClick={() => setDateFilter('')}>
                  <X aria-hidden />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {view === 'calendar' ? (
        <div className="grid gap-4 lg:grid-cols-[310px_minmax(0,1fr)] lg:items-start">
          <div className="flex flex-col gap-3">
            <MonthCalendar
              year={cursor.year}
              month={cursor.month}
              onMonthChange={(year, month) => setCursor({ year, month })}
              selected={selectedDate}
              onSelect={setSelectedDate}
              counts={counts}
            />
            <p className="px-1 text-xs leading-relaxed text-muted-foreground">
              Terracotta dots mark days with appointments. Capacity is {capacityInfo} booking
              {capacityInfo === 1 ? '' : 's'} per slot.
            </p>
          </div>

          <SectionCard
            title={`${relativeDay(selectedDate)} · ${formatDateLong(selectedDate)}`}
            description={`${dayList.length} appointment${dayList.length === 1 ? '' : 's'} shown${statusFilter !== 'all' ? ` with status “${STATUS_LABEL[statusFilter]}”` : ''}.`}
            bodyClassName="p-2 sm:p-3"
          >
            {dayList.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="Nothing booked for this day"
                description="Choose another day on the calendar or create a booking for this date."
                action={
                  <Button variant="outline" onClick={() => setNewOpen(true)}>
                    <CalendarPlus aria-hidden />
                    Book this day
                  </Button>
                }
              />
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {dayList.map((appointment) => (
                  <li key={appointment.id}>{renderRow(appointment)}</li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      ) : (
        <SectionCard bodyClassName="p-2 sm:p-3">
          <div className="hidden grid-cols-[8.25rem_minmax(0,1.25fr)_minmax(0,1fr)_6.25rem_5rem_1rem] gap-3 px-3 pb-2 text-[10px] font-medium tracking-[0.1em] text-muted-foreground uppercase sm:grid">
            <span>Date &amp; time</span>
            <span>Customer</span>
            <span>Service</span>
            <span>Status</span>
            <span>Ref</span>
            <span className="sr-only">Open</span>
          </div>
          {listFiltered.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No appointments match these filters"
              description={
                all.length === 0
                  ? 'New bookings from Voicy, the demo and your staff will appear here.'
                  : 'Try clearing the search, status or date filter to see more bookings.'
              }
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setStatusFilter('all')
                    setDateFilter('')
                  }}
                >
                  Clear filters
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col divide-y divide-line">
              {listFiltered.map((appointment) => (
                <li key={appointment.id}>{renderRow(appointment)}</li>
              ))}
            </ul>
          )}
        </SectionCard>
      )}

      <NewAppointmentDialog open={newOpen} onOpenChange={setNewOpen} company={company} onBooked={refreshDay} />

      <RescheduleDialog appointment={rescheduleTarget} company={company} onClose={() => setRescheduleId(null)} />

      <ConfirmDialog
        open={!!cancelTarget}
        onOpenChange={(open) => !open && setCancelId(null)}
        title="Cancel this appointment?"
        description={
          cancelTarget
            ? `${cancelTarget.customerName} · ${cancelTarget.serviceName} on ${formatDateLong(cancelTarget.date)} at ${formatTime(cancelTarget.time)}. The slot becomes available again and the customer is not notified automatically in this prototype.`
            : ''
        }
        confirmLabel="Cancel appointment"
        cancelLabel="Keep appointment"
        destructive
        onConfirm={() => {
          if (!cancelTarget) return
          const result = setAppointmentStatus(cancelTarget.id, 'cancelled')
          if (result.ok) toast.success(`${cancelTarget.customerName}’s appointment was cancelled`)
          else toast.error(result.error)
          setCancelId(null)
        }}
      />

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
                {detail.status === 'confirmed' || detail.status === 'pending' ? (
                  <div className="flex flex-col gap-2">
                    {detail.status === 'pending' && (
                      <Button onClick={() => confirmBooking(detail)}>
                        <Check aria-hidden />
                        Confirm booking
                      </Button>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setDetailId(null)
                          setRescheduleId(detail.id)
                        }}
                      >
                        <CalendarClock aria-hidden />
                        Reschedule
                      </Button>
                      <Button variant="outline" onClick={() => completeBooking(detail)}>
                        <Check aria-hidden />
                        Mark completed
                      </Button>
                    </div>
                    <Button
                      variant="destructive"
                      onClick={() => {
                        setDetailId(null)
                        setCancelId(detail.id)
                      }}
                    >
                      <XCircle aria-hidden />
                      Cancel appointment
                    </Button>
                  </div>
                ) : detail.status === 'cancelled' ? (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    This appointment was cancelled. Its slot is open again for new bookings.
                  </p>
                ) : (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    This visit is marked as completed and kept for your records.
                  </p>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
