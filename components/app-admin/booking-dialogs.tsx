'use client'

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CalendarPlus, Clock } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { MonthCalendar, SlotGrid } from '@/components/voicy/booking'
import { Field, InlineAlert } from '@/components/voicy/ui'
import { getSlots, hoursFor } from '@/lib/availability'
import { formatDateLong, formatDateMedium, formatTime, formatTimeRange, parseDateKey, todayKey } from '@/lib/date'
import { agentOf, companyServices } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { Appointment, Company } from '@/lib/types'

function useSlotData(company: Company, date: string, durationMin: number, ignoreId?: string) {
  const { db } = useVoicy()
  const capacity = agentOf(db, company.id)?.config.capacityPerSlot ?? db.platformSettings.defaultCapacityPerSlot
  return useMemo(
    () => getSlots(company, date, durationMin, capacity, db.appointments, ignoreId),
    [company, date, durationMin, capacity, db.appointments, ignoreId],
  )
}

export function NewAppointmentDialog({
  open,
  onOpenChange,
  company,
  onBooked,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  company: Company
  onBooked?: (date: string) => void
}) {
  const { db, createAppointment } = useVoicy()
  const services = companyServices(db, company.id)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [notes, setNotes] = useState('')
  const [date, setDate] = useState(todayKey())
  const [time, setTime] = useState('')
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [error, setError] = useState<string | null>(null)
  const [fieldError, setFieldError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    const now = new Date()
    const today = todayKey()
    setName('')
    setPhone('')
    setServiceId(services[0]?.id ?? '')
    setNotes('')
    setDate(today)
    setTime('')
    setError(null)
    setFieldError(null)
    setCursor({ year: now.getFullYear(), month: now.getMonth() })
    // Keyed to the company, not the freshly filtered `services` array, which changes identity every render.
  }, [open, company.id])

  const service = services.find((s) => s.id === serviceId)
  const durationMin = service?.durationMin ?? db.platformSettings.defaultBookingDurationMin
  const dayData = useSlotData(company, date, durationMin)
  const dateObj = parseDateKey(date)

  const serviceItems = services.map((s) => ({ value: s.id, label: `${s.name} · ${s.durationMin} min` }))

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (name.trim().length < 2) {
      setFieldError('Enter the customer’s name.')
      return
    }
    setFieldError(null)
    if (!serviceId) {
      setError('Choose a service.')
      return
    }
    if (!time) {
      setError('Choose an available start time.')
      return
    }
    const result = createAppointment({
      companyId: company.id,
      customerName: name,
      customerPhone: phone,
      serviceId,
      date,
      time,
      notes,
    })
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success(`${name.trim()} booked for ${formatDateMedium(date)} at ${formatTime(time)}`)
    onBooked?.(date)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>New appointment</DialogTitle>
          <DialogDescription>
            Book a customer into {company.name}. Times respect business hours, capacity and existing bookings.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-4">
              <Field label="Customer name" htmlFor="new-name" error={fieldError ?? undefined}>
                <Input
                  id="new-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value)
                    setFieldError(null)
                    setError(null)
                  }}
                  placeholder="e.g. Jordan Blake"
                  className="h-9 bg-card"
                  autoComplete="off"
                />
              </Field>
              <Field label="Phone number" htmlFor="new-phone" hint="Optional. Used only for the record.">
                <Input
                  id="new-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(555) 019-0000"
                  className="h-9 bg-card"
                  autoComplete="off"
                />
              </Field>
              <Field label="Service" htmlFor="new-service">
                {services.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">
                    This company has no services configured yet.
                  </p>
                ) : (
                  <Select
                    items={serviceItems}
                    value={serviceId}
                    onValueChange={(value) => {
                      setServiceId((value as string) ?? '')
                      setTime('')
                      setError(null)
                    }}
                  >
                    <SelectTrigger id="new-service" className="h-9 w-full bg-card" aria-label="Service">
                      <SelectValue placeholder="Choose a service" />
                    </SelectTrigger>
                    <SelectContent>
                      {serviceItems.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </Field>
              <Field label="Notes" htmlFor="new-notes" hint="Optional. Visible to staff only.">
                <Textarea
                  id="new-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything the front desk should know?"
                  rows={3}
                  className="min-h-20 bg-card"
                />
              </Field>
            </div>

            <div className="flex flex-col gap-3">
              <MonthCalendar
                year={cursor.year}
                month={cursor.month}
                onMonthChange={(year, month) => setCursor({ year, month })}
                selected={date}
                onSelect={(key) => {
                  setDate(key)
                  setTime('')
                  setError(null)
                }}
                showCounts={false}
              />
              <div className="rounded-xl border border-border bg-card p-3">
                <p className="flex items-center gap-2 text-xs font-medium">
                  <Clock className="size-3.5 text-primary" aria-hidden />
                  {formatDateLong(date)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {dayData.open && dayData.hours
                    ? `Open ${formatTime(dayData.hours.open)} – ${formatTime(dayData.hours.close)} · ${durationMin} min per slot`
                    : 'Closed on this day'}
                </p>
                <div className="mt-3">
                  <SlotGrid slots={dayData.slots} value={time} onChange={(value) => {
                    setTime(value)
                    setError(null)
                  }} />
                </div>
                {time && service && (
                  <p className="mt-2.5 rounded-lg bg-forest-soft px-2.5 py-1.5 text-[11px] text-primary">
                    {service.name} · {formatTimeRange(time, service.durationMin)}
                  </p>
                )}
              </div>
            </div>
          </div>

          {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={services.length === 0}>
              <CalendarPlus aria-hidden />
              Book appointment
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function RescheduleDialog({
  appointment,
  company,
  onClose,
}: {
  appointment: Appointment | null
  company: Company
  onClose: () => void
}) {
  const { db, rescheduleAppointment } = useVoicy()
  const [date, setDate] = useState(todayKey())
  const [time, setTime] = useState('')
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!appointment) return
    const parsed = parseDateKey(appointment.date)
    setDate(appointment.date)
    setTime(appointment.time)
    setError(null)
    setCursor({ year: parsed.getFullYear(), month: parsed.getMonth() })
  }, [appointment])

  const dayData = useSlotData(company, date, appointment?.durationMin ?? 30, appointment?.id)
  const unchanged = appointment ? date === appointment.date && time === appointment.time : true

  const handleSave = () => {
    if (!appointment) return
    setError(null)
    if (!time) {
      setError('Choose a new start time.')
      return
    }
    const result = rescheduleAppointment(appointment.id, date, time)
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success(`${appointment.customerName} moved to ${formatDateMedium(date)} at ${formatTime(time)}`)
    onClose()
  }

  return (
    <Dialog open={!!appointment} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Reschedule appointment</DialogTitle>
          <DialogDescription>
            {appointment
              ? `${appointment.customerName} · ${appointment.serviceName} (${appointment.durationMin} min). Currently ${formatDateLong(appointment.date)} at ${formatTime(appointment.time)}.`
              : ''}
          </DialogDescription>
        </DialogHeader>

        {appointment && (
          <div className="flex flex-col gap-4">
            <MonthCalendar
              year={cursor.year}
              month={cursor.month}
              onMonthChange={(year, month) => setCursor({ year, month })}
              selected={date}
              onSelect={(key) => {
                setDate(key)
                setTime('')
                setError(null)
              }}
              showCounts={false}
            />
            <div className="rounded-xl border border-border bg-card p-3">
              <p className="text-xs font-medium">{formatDateLong(date)}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {dayData.open && dayData.hours
                  ? `Open ${formatTime(dayData.hours.open)} – ${formatTime(dayData.hours.close)}`
                  : 'Closed on this day'}
              </p>
              <div className="mt-3">
                <SlotGrid
                  slots={dayData.slots}
                  value={time}
                  onChange={(value) => {
                    setTime(value)
                    setError(null)
                  }}
                />
              </div>
            </div>

            {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}
            {unchanged && !error && (
              <p className="text-xs text-muted-foreground">Pick a different date or time to save a change.</p>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={onClose}>
                Keep current time
              </Button>
              <Button onClick={handleSave} disabled={!time || unchanged}>
                Save new time
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
