'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarCheck,
  MessageCircle,
  PhoneOff,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LiveDot, Waveform } from '@/components/voicy/brand'
import { MonthCalendar, SlotGrid } from '@/components/voicy/booking'
import { initialsOf } from '@/components/voicy/app-shell'
import { MessageThread } from '@/components/voicy/conversation-ui'
import {
  Field,
  InlineAlert,
  Pill,
  SectionCard,
  SimulatedPill,
} from '@/components/voicy/ui'
import { getSlots, hoursFor } from '@/lib/availability'
import { formatDateMedium, formatTime, formatTimeRange, relativeDay, todayKey, weekdayOf } from '@/lib/date'
import { agentOf, companyServices } from '@/lib/queries'
import { uid, useVoicy } from '@/lib/store'
import type { Company, Message, MessageRole } from '@/lib/types'
import { WEEKDAY_LABEL } from '@/lib/types'

function formatTimer(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function listTimes(times: string[]) {
  const formatted = times.map(formatTime)
  if (formatted.length <= 1) return formatted.join('')
  if (formatted.length === 2) return `${formatted[0]} or ${formatted[1]}`
  return `${formatted.slice(0, -1).join(', ')} or ${formatted[formatted.length - 1]}`
}

export function DemoSession({
  company,
  channel,
  onConfirmed,
  onLeave,
}: {
  company: Company
  channel: 'voice' | 'whatsapp'
  onConfirmed: (appointmentId: string) => void
  onLeave: () => void
}) {
  const { db, user, bookFromDemo } = useVoicy()

  const agent = agentOf(db, company.id)
  const liveConfig = agent?.versions.find((version) => version.version === agent.publishedVersion)?.snapshot
  const offered = useMemo(
    () => companyServices(db, company.id).filter((service) => liveConfig?.services.includes(service.name)),
    [db, company.id, liveConfig],
  )
  const greeting = liveConfig?.greeting || company.display.greeting
  const capacity = liveConfig?.capacityPerSlot ?? db.platformSettings.defaultCapacityPerSlot

  const [transcript, setTranscript] = useState<Message[]>(() => [
    { id: uid('msg'), conversationId: 'demo', role: 'voicy', text: greeting, at: new Date().toISOString() },
  ])
  const [name, setName] = useState(user?.name ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [serviceId, setServiceId] = useState('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [muted, setMuted] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [cursor, setCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const confirmLock = useRef(false)

  useEffect(() => {
    if (channel !== 'voice' || confirmed) return
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000)
    return () => window.clearInterval(timer)
  }, [channel, confirmed])

  const service = offered.find((item) => item.id === serviceId)
  const durationMin = service?.durationMin ?? liveConfig?.bookingDurationMin ?? 30
  const dayData = useMemo(
    () => getSlots(company, date || todayKey(), durationMin, capacity, db.appointments),
    [company, date, durationMin, capacity, db.appointments],
  )
  const hours = date ? hoursFor(company, date) : null

  const push = (lines: { role: MessageRole; text: string }[]) => {
    const at = new Date().toISOString()
    setTranscript((prev) => [
      ...prev,
      ...lines.map((line, index) => ({ id: `${uid('msg')}${index}`, conversationId: 'demo', at, ...line })),
    ])
  }

  const chooseService = (id: string) => {
    if (id === serviceId) return
    setServiceId(id)
    setTime('')
    setError(null)
    const picked = offered.find((item) => item.id === id)
    if (!picked) return
    push([
      { role: 'customer', text: `I\u2019d like to book a ${picked.name}.` },
      {
        role: 'voicy',
        text: `${picked.name} takes ${picked.durationMin} minutes and is $${picked.price}. Which day would suit you?`,
      },
    ])
  }

  const chooseDate = (key: string) => {
    setDate(key)
    setTime('')
    setError(null)
    if (!key || !service) return
    const dateHours = hoursFor(company, key)
    if (!dateHours) {
      push([
        { role: 'customer', text: `How about ${formatDateMedium(key)}?` },
        {
          role: 'voicy',
          text: `We are closed on ${WEEKDAY_LABEL[weekdayOf(key)]}. Would you like to try another day?`,
        },
      ])
      return
    }
    const day = getSlots(company, key, service.durationMin, capacity, db.appointments)
    const open = day.slots.filter((slot) => slot.available).slice(0, 3)
    push([
      { role: 'customer', text: `How about ${formatDateMedium(key)}?` },
      {
        role: 'voicy',
        text: open.length
          ? `I have ${listTimes(open.map((slot) => slot.time))} open on ${formatDateMedium(key)} for a ${service.name}. Which time works for you?`
          : `That day is fully booked for a ${service.name}. Would you like to try another day?`,
      },
    ])
  }

  const chooseTime = (value: string) => {
    if (value === time) return
    setTime(value)
    setError(null)
    if (!service || !date) return
    const paired = name.trim()
      ? `I\u2019ll put it under ${name.trim()}. Check the booking summary and confirm when you\u2019re ready.`
      : 'What name should I put the booking under?'
    push([
      { role: 'customer', text: `Could I get ${formatTime(value)}?` },
      { role: 'voicy', text: `${formatTime(value)} on ${formatDateMedium(date)} is open. ${paired}` },
    ])
  }

  const missing = !service
    ? 'Choose a service to start.'
    : !date
      ? 'Pick a day on the calendar.'
      : !time
        ? 'Pick an available time.'
        : name.trim().length < 2
          ? 'Tell Voicy your name to confirm.'
          : null

  const handleConfirm = () => {
    if (confirmLock.current || confirmed) return
    setError(null)
    if (!service || !date || !time) {
      setError('Choose a service, a day and a time first.')
      return
    }
    if (name.trim().length < 2) {
      setError('Tell Voicy your name to confirm the booking.')
      return
    }
    confirmLock.current = true

    const at = new Date().toISOString()
    const notice = company.display.bookingNotice ? ` ${company.display.bookingNotice}` : ''
    const finalLines: Message[] = [
      {
        id: `${uid('msg')}c`,
        conversationId: 'demo',
        role: 'customer',
        text: `Yes, please book it for ${name.trim()}.`,
        at,
      },
      {
        id: `${uid('msg')}v`,
        conversationId: 'demo',
        role: 'voicy',
        text: `You\u2019re booked for a ${service.name} on ${formatDateMedium(date)} at ${formatTime(time)}, ${name.trim()}.${notice}`,
        at,
      },
    ]

    const result = bookFromDemo({
      companyId: company.id,
      customerName: name,
      customerPhone: phone,
      serviceId: service.id,
      date,
      time,
      channel,
      transcript: [...transcript, ...finalLines].map((message) => ({
        role: message.role,
        text: message.text,
        at: message.at,
      })),
    })

    if (!result.ok) {
      confirmLock.current = false
      setError(result.error)
      return
    }

    setConfirmed(true)
    setTranscript((prev) => [...prev, ...finalLines])
    onConfirmed(result.id ?? '')
  }

  const transcriptForView = transcript.map((message) => ({ ...message, conversationId: company.id }))

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
      <section aria-label={channel === 'voice' ? 'Simulated call' : 'Simulated WhatsApp chat'}>
        {channel === 'voice' ? (
          <div className="flex h-[580px] flex-col overflow-hidden rounded-3xl bg-primary text-primary-foreground shadow-[0_28px_60px_-36px_rgba(32,61,50,0.7)] lg:h-[680px]">
            <div className="flex items-start justify-between gap-3 p-5 pb-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-foreground/10 text-xs font-semibold">
                  {initialsOf(company.name)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{company.name}</p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-primary-foreground/65">
                    <LiveDot className="text-primary-foreground" />
                    Incoming call · Voicy answering
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {muted && (
                  <Pill className="border border-primary-foreground/25 text-primary-foreground/80">Muted</Pill>
                )}
                <span className="rounded-full border border-primary-foreground/20 px-2.5 py-1 font-mono text-[11px] text-primary-foreground/80">
                  {formatTimer(seconds)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center px-5 pb-2">
              <Waveform bars={34} height={42} active={!muted} className="w-full text-primary-foreground/90" />
            </div>

            <div className="mx-5 mb-3 flex items-center justify-between rounded-xl bg-primary-foreground/[0.07] px-3 py-2 text-[10px] font-medium tracking-[0.12em] text-primary-foreground/65 uppercase">
              <span>Live transcript</span>
              <span>Simulated call</span>
            </div>

            <div className="scrollbar-thin flex-1 overflow-y-auto px-4 pb-2">
              <MessageThread
                tone="dark"
                messages={transcriptForView}
                customerName={name.trim() || 'You'}
                viewerLabel="Staff"
              />
            </div>

            <div className="flex items-center gap-2 border-t border-primary-foreground/10 p-4">
              <Button
                variant="outline"
                className="flex-1 border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                onClick={() => setMuted((value) => !value)}
                aria-pressed={muted}
              >
                {muted ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}
                {muted ? 'Unmute' : 'Mute'}
              </Button>
              <Button
                variant="outline"
                className="flex-1 border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                onClick={onLeave}
              >
                <PhoneOff aria-hidden />
                End call
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex h-[580px] flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-[0_24px_50px_-34px_rgba(36,38,34,0.4)] lg:h-[680px]">
            <div className="flex items-center justify-between gap-3 border-b border-line p-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-forest-soft text-primary">
                  <MessageCircle className="size-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{company.name}</p>
                  <p className="text-[11px] text-muted-foreground">WhatsApp · Voicy replies</p>
                </div>
              </div>
              <SimulatedPill label="Simulated chat" />
            </div>

            <div className="scrollbar-thin flex-1 overflow-y-auto bg-background/50 p-4">
              <MessageThread messages={transcriptForView} customerName={name.trim() || 'You'} viewerLabel="Staff" />
            </div>

            <div className="flex items-start gap-2 border-t border-line bg-card px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
              <MessageCircle className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
              <p>
                Reply to Voicy by choosing details in the booking form — each choice appears here as a message. No real
                WhatsApp message is sent.
              </p>
            </div>
          </div>
        )}
      </section>

      <SectionCard
        title="Your booking"
        description={`Voicy is answering for ${company.name} on ${channel === 'voice' ? 'a voice call' : 'WhatsApp'}.`}
        actions={<SimulatedPill />}
      >
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Your name" htmlFor="demo-name">
              <Input
                id="demo-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setError(null)
                }}
                placeholder="e.g. Riley Morgan"
                autoComplete="name"
                className="h-9 bg-card"
              />
            </Field>
            <Field label="Phone (optional)" htmlFor="demo-phone">
              <Input
                id="demo-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="(555) 019-0000"
                autoComplete="tel"
                className="h-9 bg-card"
              />
            </Field>
          </div>

          <Field
            label="Service"
            htmlFor="demo-service"
            hint={service ? `${service.durationMin} min · $${service.price} — ${service.description}` : 'Choose what you are coming in for.'}
          >
            <Select
              items={offered.map((item) => ({ value: item.id, label: `${item.name} · ${item.durationMin} min · $${item.price}` }))}
              value={serviceId}
              onValueChange={(value) => chooseService((value as string) ?? '')}
            >
              <SelectTrigger id="demo-service" className="h-9 w-full bg-card" aria-label="Service">
                <SelectValue placeholder="Choose a service" />
              </SelectTrigger>
              <SelectContent>
                {offered.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {`${item.name} · ${item.durationMin} min · $${item.price}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-medium">Day</p>
              {service ? (
                <MonthCalendar
                  year={cursor.year}
                  month={cursor.month}
                  onMonthChange={(year, month) => setCursor({ year, month })}
                  selected={date}
                  onSelect={chooseDate}
                  showCounts={false}
                  minDate={todayKey()}
                />
              ) : (
                <div className="flex h-[272px] items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-xs leading-relaxed text-muted-foreground">
                  Choose a service first and Voicy will show open days.
                </div>
              )}
            </div>
            <div>
              <p className="mb-1.5 text-xs font-medium">Available times</p>
              {service && date ? (
                <div className="rounded-xl border border-border bg-card p-3">
                  <p className="text-[11px] leading-relaxed text-muted-foreground">
                    {formatDateMedium(date)} ·{' '}
                    {hours ? `Open ${formatTime(hours.open)} – ${formatTime(hours.close)}` : 'Closed'} · {durationMin} min
                  </p>
                  <div className="mt-2.5">
                    <SlotGrid
                      slots={dayData.slots}
                      value={time}
                      onChange={chooseTime}
                      emptyLabel={
                        hours
                          ? 'No open times left on this day for this service. Try another day.'
                          : `Closed on ${WEEKDAY_LABEL[weekdayOf(date)]}. Pick another day.`
                      }
                    />
                  </div>
                </div>
              ) : (
                <div className="flex h-[220px] items-center justify-center rounded-xl border border-dashed border-border px-4 text-center text-xs leading-relaxed text-muted-foreground">
                  {service ? 'Pick a day to see open times.' : 'Open times appear once you pick a service and a day.'}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-line bg-background px-3 py-2.5 text-xs">
            <p className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">Booking summary</p>
            {service || date || time ? (
              <dl className="mt-1.5 flex flex-col gap-1">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Service</dt>
                  <dd className="text-right font-medium">{service ? service.name : '—'}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">When</dt>
                  <dd className="text-right font-medium">
                    {service && date && time
                      ? `${relativeDay(date)} · ${formatTimeRange(time, durationMin)}`
                      : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Duration & price</dt>
                  <dd className="text-right font-medium">
                    {service ? `${service.durationMin} min · $${service.price}` : '—'}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-1 text-muted-foreground">Nothing chosen yet.</p>
            )}
          </div>

          {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

          <Button size="lg" className="h-10 w-full" onClick={handleConfirm} disabled={!!missing || confirmed}>
            <CalendarCheck aria-hidden />
            Confirm booking
          </Button>
          {missing && !error && <p className="text-center text-xs text-muted-foreground">{missing}</p>}
          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            Simulated booking — no payment is taken and no real call or message is sent. Confirming writes the
            appointment and transcript to {company.name}’s workspace.
          </p>
        </div>
      </SectionCard>
    </div>
  )
}
