'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarDays, ChevronRight, MessageSquareText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { APPOINTMENT_CHANNEL_LABEL, AppointmentDetail } from '@/components/voicy/appointment-detail'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import {
  AppointmentStatusPill,
  EmptyState,
  PageHeader,
  SearchField,
  SectionCard,
} from '@/components/voicy/ui'
import { formatDateMedium, formatTime, relativeDay } from '@/lib/date'
import { companyName, scheduleSort } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { AppointmentStatus } from '@/lib/types'

type StatusFilter = 'all' | AppointmentStatus

const STATUS_ITEMS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All statuses' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'pending', label: 'Pending' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export default function PlatformAppointmentsPage() {
  const { db, ready } = useVoicy()
  const { scopeId, setScopeId, scopedCompanyId } = usePlatformScope()
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [detailId, setDetailId] = useState<string | null>(null)
  const deepLinkHandled = useRef(false)

  const companyItems = useMemo(
    () => [
      { value: 'all', label: 'All companies' },
      ...db.companies.map((company) => ({
        value: company.id,
        label: company.active ? company.name : `${company.name} (deactivated)`,
      })),
    ],
    [db.companies],
  )

  useEffect(() => {
    if (!ready || deepLinkHandled.current) return
    deepLinkHandled.current = true
    const param = new URLSearchParams(window.location.search).get('appointment')
    if (param) setDetailId(param)
  }, [ready])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const source = scopedCompanyId
      ? db.appointments.filter((appointment) => appointment.companyId === scopedCompanyId)
      : db.appointments
    return source
      .filter((appointment) => statusFilter === 'all' || appointment.status === statusFilter)
      .filter((appointment) => {
        if (!q) return true
        return [
          appointment.customerName,
          appointment.customerPhone,
          appointment.serviceName,
          appointment.reference,
          companyName(db, appointment.companyId),
        ]
          .join(' ')
          .toLowerCase()
          .includes(q)
      })
      .sort((a, b) => scheduleSort(b, a))
  }, [db, scopedCompanyId, statusFilter, search])

  const detail = detailId ? db.appointments.find((appointment) => appointment.id === detailId) ?? null : null

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={scopedCompanyId ? 'Company scope' : 'Platform-wide view'}
        title="Appointments"
        description="Every booking on the platform, whether it came from a Voicy call, a WhatsApp chat, the customer demo or a company’s staff. Open a record to see who booked it, which channel and the linked transcript."
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchField
          label="Search appointments"
          placeholder="Search customer, service, company or reference"
          value={search}
          onChange={setSearch}
          className="w-full sm:w-80"
        />
        <Select items={companyItems} value={scopeId === 'all' ? 'all' : scopeId} onValueChange={(value) => setScopeId((value as string) ?? 'all')}>
          <SelectTrigger className="w-[12rem] bg-card" aria-label="Filter by company">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {companyItems.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          items={STATUS_ITEMS}
          value={statusFilter}
          onValueChange={(value) => setStatusFilter((value as StatusFilter) ?? 'all')}
        >
          <SelectTrigger className="w-[9.5rem] bg-card" aria-label="Filter by status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_ITEMS.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="ml-auto text-xs text-muted-foreground" aria-live="polite">
          {filtered.length} booking{filtered.length === 1 ? '' : 's'}
        </p>
      </div>

      <SectionCard bodyClassName="p-0">
        {filtered.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No appointments match this view"
            description="Try clearing the search, status or company filter. New bookings from Voicy, the demo or staff appear here instantly."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearch('')
                  setStatusFilter('all')
                  setScopeId('all')
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4 sm:pl-5">When</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Channel</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Ref</TableHead>
                  <TableHead className="pr-4 text-right sm:pr-5">
                    <span className="sr-only">Open</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((appointment) => (
                  <TableRow key={appointment.id}>
                    <TableCell className="pl-4 whitespace-nowrap sm:pl-5">
                      <span className="block text-sm">{formatDateMedium(appointment.date)}</span>
                      <span className="block font-mono text-[11px] text-muted-foreground">
                        {formatTime(appointment.time)} · {appointment.durationMin} min
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="block text-sm font-medium">{appointment.customerName}</span>
                      <span className="block text-xs text-muted-foreground">{appointment.customerPhone || '—'}</span>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/platform/companies/${appointment.companyId}`}
                        className="text-sm underline-offset-4 hover:underline"
                      >
                        {companyName(db, appointment.companyId)}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <span className="block text-sm">{appointment.serviceName}</span>
                      <span className="block text-xs text-muted-foreground">{appointment.durationMin} min</span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">
                      {APPOINTMENT_CHANNEL_LABEL[appointment.channel]}
                      <span className="block text-muted-foreground">
                        {appointment.source === 'demo'
                          ? 'Customer demo'
                          : appointment.source === 'staff'
                            ? 'Added by staff'
                            : 'Existing booking'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <AppointmentStatusPill status={appointment.status} />
                    </TableCell>
                    <TableCell className="font-mono text-[11px] whitespace-nowrap text-muted-foreground">
                      {appointment.reference}
                    </TableCell>
                    <TableCell className="pr-4 text-right sm:pr-5">
                      <Button variant="outline" size="sm" onClick={() => setDetailId(appointment.id)}>
                        Open
                        <ChevronRight aria-hidden />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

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
                <AppointmentDetail appointment={detail} db={db} showCompany />
              </div>
              <div className="flex flex-col gap-2 border-t border-line p-4">
                {detail.conversationId && (
                  <Button
                    onClick={() => {
                      setScopeId(detail.companyId)
                      router.push(`/platform/inbox?conversation=${detail.conversationId}`)
                    }}
                  >
                    <MessageSquareText aria-hidden />
                    Open transcript in inbox
                  </Button>
                )}
                <Button variant="outline" render={<Link href={`/platform/companies/${detail.companyId}`} />}>
                  Open company record
                </Button>
                <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                  Platform view is read-only. Company admins reschedule or cancel from their own workspace.
                </p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
