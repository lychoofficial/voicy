import { fromMinutes, isPastSlot, toMinutes, weekdayOf } from './date'
import type { Agent, Appointment, Company, DayHours, Database } from './types'

export const SLOT_STEP_MIN = 30

export type SlotStatus = 'available' | 'full' | 'past' | 'late'

export type Slot = {
  time: string
  status: SlotStatus
  available: boolean
  taken: number
  capacity: number
}

export type SlotDay = {
  open: boolean
  hours: DayHours
  slots: Slot[]
}

export function hoursFor(company: Pick<Company, 'hours'>, date: string): DayHours {
  return company.hours[weekdayOf(date)] ?? null
}

function overlaps(appt: Appointment, date: string, startMin: number, endMin: number) {
  if (appt.date !== date || appt.status === 'cancelled') return false
  const aStart = toMinutes(appt.time)
  const aEnd = aStart + appt.durationMin
  return aStart < endMin && aEnd > startMin
}

export type SlotInput = {
  company: Company
  durationMin: number
  capacity: number
  appointments: Appointment[]
  ignoreAppointmentId?: string
}

function activeFor(input: SlotInput) {
  return input.ignoreAppointmentId
    ? input.appointments.filter((a) => a.id !== input.ignoreAppointmentId)
    : input.appointments
}

export function getSlots(
  company: Company,
  date: string,
  durationMin: number,
  capacity: number,
  appointments: Appointment[],
  ignoreAppointmentId?: string,
): SlotDay {
  const hours = hoursFor(company, date)
  if (!hours) return { open: false, hours: null, slots: [] }

  const relevant = appointments.filter((a) => {
    if (a.companyId !== company.id) return false
    if (a.date !== date || a.status === 'cancelled') return false
    return !ignoreAppointmentId || a.id !== ignoreAppointmentId
  })

  const openMin = toMinutes(hours.open)
  const closeMin = toMinutes(hours.close)
  const safeCapacity = Math.max(1, capacity)
  const slots: Slot[] = []

  for (let t = openMin; t + durationMin <= closeMin; t += SLOT_STEP_MIN) {
    const time = fromMinutes(t)
    const taken = relevant.filter((a) => overlaps(a, date, t, t + durationMin)).length
    let status: SlotStatus = 'available'
    if (isPastSlot(date, time)) status = 'past'
    else if (taken >= safeCapacity) status = 'full'

    slots.push({
      time,
      status,
      available: status === 'available',
      taken,
      capacity: safeCapacity,
    })
  }

  return { open: true, hours, slots }
}

export type SlotCheck = { ok: true } | { ok: false; error: string }

export function validateSlot(
  company: Company,
  date: string,
  time: string,
  durationMin: number,
  capacity: number,
  appointments: Appointment[],
  ignoreAppointmentId?: string,
): SlotCheck {
  const hours = hoursFor(company, date)
  if (!hours) return { ok: false, error: 'The business is closed on this day.' }

  const start = toMinutes(time)
  const end = start + durationMin
  if (start < toMinutes(hours.open) || end > toMinutes(hours.close)) {
    return { ok: false, error: 'That time falls outside business hours.' }
  }
  if (isPastSlot(date, time)) return { ok: false, error: 'That time has already passed.' }

  if ((start - toMinutes(hours.open)) % SLOT_STEP_MIN !== 0) {
    return { ok: false, error: 'Please choose one of the available start times.' }
  }

  const taken = activeFor({ company, durationMin, capacity, appointments, ignoreAppointmentId }).filter(
    (a) => a.companyId === company.id && overlaps(a, date, start, end),
  ).length

  if (taken >= Math.max(1, capacity)) {
    return { ok: false, error: 'That slot was just taken. Please choose another time.' }
  }
  return { ok: true }
}

export function findAgent(db: Database, companyId: string): Agent | undefined {
  return db.agents.find((a) => a.companyId === companyId)
}

export function bookingRules(db: Database, companyId: string) {
  const agent = findAgent(db, companyId)
  const company = db.companies.find((c) => c.id === companyId)
  return {
    agent,
    company,
    durationMin: agent?.config.bookingDurationMin ?? db.platformSettings.defaultBookingDurationMin,
    capacity: agent?.config.capacityPerSlot ?? db.platformSettings.defaultCapacityPerSlot,
  }
}

/** First few open days for a company, used for "next available" hints. */
export function nextOpenDays(company: Company, from: string, count = 3): string[] {
  const out: string[] = []
  const start = new Date(`${from}T00:00:00`)
  for (let i = 0; i < 21 && out.length < count; i++) {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (hoursFor(company, key)) out.push(key)
  }
  return out
}
