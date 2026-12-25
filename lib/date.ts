const pad = (n: number) => String(n).padStart(2, '0')

/** Local calendar key, YYYY-MM-DD. Never use toISOString here: it shifts the day in some timezones. */
export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function addDays(d: Date, days: number): Date {
  const next = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  next.setDate(next.getDate() + days)
  return next
}

export function todayKey(): string {
  return dateKey(new Date())
}

export function weekdayOf(key: string): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  return parseDateKey(key).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export function fromMinutes(total: number): string {
  const safe = Math.max(0, Math.min(total, 23 * 60 + 59))
  return `${pad(Math.floor(safe / 60))}:${pad(safe % 60)}`
}

export function addMinutes(hhmm: string, minutes: number): string {
  return fromMinutes(toMinutes(hhmm) + minutes)
}

export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number)
  const suffix = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${pad(m || 0)} ${suffix}`
}

export function formatTimeRange(start: string, durationMin: number): string {
  return `${formatTime(start)} – ${formatTime(addMinutes(start, durationMin))}`
}

export function formatDateLong(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

export function formatDateMedium(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}

export function formatDateShort(key: string): string {
  return parseDateKey(key).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function relativeDay(key: string): string {
  const today = todayKey()
  if (key === today) return 'Today'
  if (key === dateKey(addDays(new Date(), 1))) return 'Tomorrow'
  if (key === dateKey(addDays(new Date(), -1))) return 'Yesterday'
  return formatDateMedium(key)
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime()
  const diff = Date.now() - then
  const abs = Math.abs(diff)
  const mins = Math.round(abs / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return diff >= 0 ? `${mins} min ago` : `in ${mins} min`
  const hours = Math.round(mins / 60)
  if (hours < 24) return diff >= 0 ? `${hours} hr ago` : `in ${hours} hr`
  const days = Math.round(hours / 24)
  if (days < 7) return diff >= 0 ? `${days} d ago` : `in ${days} d`
  return formatDateShort(dateKey(new Date(iso)))
}

export function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
}

export function formatTimestamp(iso: string): string {
  const d = new Date(iso)
  const key = dateKey(d)
  const today = todayKey()
  const day =
    key === today
      ? 'Today'
      : key === dateKey(addDays(new Date(), -1))
        ? 'Yesterday'
        : formatDateMedium(key)
  return `${day}, ${formatClock(iso)}`
}

export function isPastSlot(date: string, time: string): boolean {
  const [h, m] = time.split(':').map(Number)
  const d = parseDateKey(date)
  d.setHours(h, m, 0, 0)
  return d.getTime() <= Date.now()
}

export function monthMatrix(year: number, month: number): string[] {
  const first = new Date(year, month, 1)
  const start = new Date(year, month, 1 - first.getDay())
  return Array.from({ length: 42 }, (_, i) => dateKey(addDays(start, i)))
}
