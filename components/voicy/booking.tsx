'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Slot } from '@/lib/availability'
import { formatDateMedium, formatTime, monthMatrix, parseDateKey, todayKey } from '@/lib/date'
import { cn } from '@/lib/utils'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

export function MonthCalendar({
  year,
  month,
  onMonthChange,
  selected,
  onSelect,
  counts = {},
  showCounts = true,
  minDate,
  className,
}: {
  year: number
  month: number
  onMonthChange: (year: number, month: number) => void
  selected: string
  onSelect: (date: string) => void
  counts?: Record<string, number>
  showCounts?: boolean
  minDate?: string
  className?: string
}) {
  const days = monthMatrix(year, month)
  const today = todayKey()
  const label = new Date(year, month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return (
    <div className={cn('rounded-xl border border-border bg-card p-3', className)}>
      <div className="flex items-center justify-between gap-2 px-1 pb-2">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Previous month"
          onClick={() => onMonthChange(month === 0 ? year - 1 : year, (month + 11) % 12)}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <p className="text-sm font-medium" aria-live="polite">
          {label}
        </p>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Next month"
          onClick={() => onMonthChange(month === 11 ? year + 1 : year, (month + 1) % 12)}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted-foreground">
        {WEEKDAYS.map((day) => (
          <span key={day} className="py-1">
            {day}
          </span>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((key) => {
          const date = parseDateKey(key)
          const inMonth = date.getMonth() === month
          if (!inMonth) return <span key={key} aria-hidden />
          const isSelected = key === selected
          const isToday = key === today
          const count = counts[key] ?? 0
          const tooEarly = !!minDate && key < minDate
          return (
            <button
              key={key}
              type="button"
              disabled={tooEarly}
              onClick={() => onSelect(key)}
              aria-pressed={isSelected}
              aria-label={`${formatDateMedium(key)}${showCounts && count > 0 ? `, ${count} appointment${count === 1 ? '' : 's'}` : ''}`}
              className={cn(
                'relative flex aspect-square flex-col items-center justify-center rounded-lg text-[13px] transition-colors',
                isSelected
                  ? 'bg-primary font-medium text-primary-foreground'
                  : tooEarly
                    ? 'cursor-not-allowed text-muted-foreground/40'
                    : 'text-foreground hover:bg-muted',
                isToday && !isSelected && !tooEarly && 'ring-1 ring-primary/40',
              )}
            >
              <span className="leading-none">{date.getDate()}</span>
              {showCounts && count > 0 && (
                <span
                  aria-hidden
                  className={cn('absolute bottom-1.5 size-1 rounded-full', isSelected ? 'bg-primary-foreground' : 'bg-terracotta')}
                />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function SlotGrid({
  slots,
  value,
  onChange,
  emptyLabel = 'No start times are available for this date.',
  className,
}: {
  slots: Slot[]
  value: string
  onChange: (time: string) => void
  emptyLabel?: string
  className?: string
}) {
  if (slots.length === 0) {
    return <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-xs text-muted-foreground">{emptyLabel}</p>
  }

  return (
    <div className={cn('grid grid-cols-3 gap-1.5 sm:grid-cols-4', className)} role="group" aria-label="Available start times">
      {slots.map((slot) => {
        const selected = slot.time === value
        const reason = slot.status === 'full' ? 'Fully booked' : slot.status === 'past' ? 'Time has passed' : slot.status === 'late' ? 'Not enough time' : null
        return (
          <button
            key={slot.time}
            type="button"
            disabled={!slot.available}
            aria-pressed={selected}
            aria-label={`${formatTime(slot.time)}${reason ? `, ${reason.toLowerCase()}` : ''}`}
            title={reason ?? undefined}
            onClick={() => onChange(slot.time)}
            className={cn(
              'flex h-9 items-center justify-center rounded-lg border text-[0.8rem] font-medium transition-colors',
              selected
                ? 'border-primary bg-primary text-primary-foreground'
                : slot.available
                  ? 'border-border bg-card text-foreground hover:border-primary/50 hover:bg-forest-soft/60'
                  : 'cursor-not-allowed border-transparent bg-muted text-muted-foreground/60 line-through',
            )}
          >
            {formatTime(slot.time)}
          </button>
        )
      })}
    </div>
  )
}
