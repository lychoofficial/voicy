'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CalendarDays,
  Check,
  Clock,
  Inbox,
  Info,
  MessageCircle,
  PhoneCall,
  RotateCcw,
  Scissors,
  Stethoscope,
} from 'lucide-react'
import { toast } from 'sonner'
import { DemoHeader } from '@/components/demo/demo-header'
import { DemoSession } from '@/components/demo/session'
import { Button } from '@/components/ui/button'
import { Waveform } from '@/components/voicy/brand'
import { ConfirmDialog, Pill, SectionCard, SimulatedPill } from '@/components/voicy/ui'
import { hoursFor } from '@/lib/availability'
import {
  formatDateLong,
  formatDateMedium,
  formatTime,
  formatTimeRange,
  relativeDay,
  todayKey,
} from '@/lib/date'
import { adminsOf, agentOf, channelFor, companyById, companyServices } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { Company, Database } from '@/lib/types'

type Step = 'loading' | 'choose' | 'chat' | 'done'

function SummaryRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">{label}</dt>
      <dd className={`mt-1 text-sm break-words ${mono ? 'font-mono text-[13px]' : 'font-medium'}`}>{value}</dd>
    </div>
  )
}

function BusinessCard({
  company,
  db,
  onStart,
}: {
  company: Company
  db: Database
  onStart: (company: Company, channel: 'voice' | 'whatsapp') => void
}) {
  const agent = agentOf(db, company.id)
  const live = agent?.versions.find((version) => version.version === agent.publishedVersion)?.snapshot
  const services = companyServices(db, company.id).filter((service) => live?.services.includes(service.name))
  const voice = channelFor(db, company.id, 'voice')
  const whatsapp = channelFor(db, company.id, 'whatsapp')
  const today = hoursFor(company, todayKey())
  const blocked = !company.active || !live
  const voiceOff = !voice || voice.status !== 'active'
  const whatsappOff = !whatsapp || whatsapp.status !== 'active'

  const notes: string[] = []
  if (!company.active) notes.push('This business is deactivated.')
  if (!live) notes.push('Voicy is not published for this business yet.')
  if (!blocked && (voiceOff || whatsappOff)) {
    notes.push(
      voiceOff && whatsappOff
        ? 'Both channels are paused right now.'
        : voiceOff
          ? 'Voice is paused — WhatsApp still works.'
          : 'WhatsApp is paused — voice still works.',
    )
  }

  const KindIcon = company.kind === 'clinic' ? Stethoscope : Scissors

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgba(36,38,34,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-forest-soft text-primary">
            <KindIcon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-[0.95rem] font-semibold">{company.name}</h2>
            <p className="truncate text-xs text-muted-foreground">
              {company.kind === 'clinic' ? 'Clinic' : 'Salon'}
              {company.address ? ` · ${company.address}` : ''}
            </p>
          </div>
        </div>
        {!company.active ? (
          <Pill tone="muted">Paused</Pill>
        ) : !live ? (
          <Pill tone="terracotta">Coming soon</Pill>
        ) : (
          <Pill tone="forest">Open</Pill>
        )}
      </div>

      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{company.tagline}</p>

      <p className="mt-4 flex items-center gap-2 text-xs text-foreground/80">
        <Clock className="size-3.5 shrink-0 text-primary" aria-hidden />
        {today ? `Today · ${formatTime(today.open)} – ${formatTime(today.close)}` : 'Closed today'}
      </p>

      <ul className="mt-4 flex flex-1 flex-col gap-1.5 border-t border-line pt-4">
        {services.length === 0 ? (
          <li className="text-xs text-muted-foreground">No published services yet.</li>
        ) : (
          services.slice(0, 3).map((service) => (
            <li key={service.id} className="flex items-baseline justify-between gap-3 text-xs">
              <span className="text-foreground">{service.name}</span>
              <span className="shrink-0 text-muted-foreground">
                {service.durationMin} min · ${service.price}
              </span>
            </li>
          ))
        )}
        {services.length > 3 && (
          <li className="text-[11px] text-muted-foreground">
            + {services.length - 3} more service{services.length - 3 === 1 ? '' : 's'}
          </li>
        )}
      </ul>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button
          className="flex-1"
          onClick={() => onStart(company, 'voice')}
          disabled={blocked || voiceOff}
          aria-label={`Start a simulated voice call with ${company.name}`}
        >
          <PhoneCall aria-hidden />
          Start call
        </Button>
        <Button
          variant="outline"
          className="flex-1"
          onClick={() => onStart(company, 'whatsapp')}
          disabled={blocked || whatsappOff}
          aria-label={`Start a simulated WhatsApp chat with ${company.name}`}
        >
          <MessageCircle aria-hidden />
          WhatsApp
        </Button>
      </div>

      {notes.length > 0 && (
        <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
          <Info className="mt-0.5 size-3 shrink-0" aria-hidden />
          {notes.join(' ')}
        </p>
      )}
    </article>
  )
}

export default function DemoPage() {
  const { db, ready, user, resetDemo } = useVoicy()
  const [step, setStep] = useState<Step>('loading')
  const [companyId, setCompanyId] = useState<string | null>(null)
  const [channel, setChannel] = useState<'voice' | 'whatsapp'>('voice')
  const [sessionKey, setSessionKey] = useState(0)
  const [doneAppointmentId, setDoneAppointmentId] = useState<string | null>(null)
  const [leaveOpen, setLeaveOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)

  useEffect(() => {
    if (!ready || step !== 'loading') return
    const booked = db.conversations.find(
      (conversation) => conversation.demoSessionId === db.demo.sessionId && conversation.appointmentId,
    )
    if (booked?.appointmentId && db.appointments.some((appointment) => appointment.id === booked.appointmentId)) {
      setDoneAppointmentId(booked.appointmentId)
      setStep('done')
    } else {
      setStep('choose')
    }
  }, [ready, step, db])

  const company = companyById(db, companyId)

  const startSession = (target: Company, nextChannel: 'voice' | 'whatsapp') => {
    const agent = agentOf(db, target.id)
    const live = agent?.versions.find((version) => version.version === agent.publishedVersion)
    const targetChannel = channelFor(db, target.id, nextChannel)
    if (!target.active) {
      toast.error('This business is not accepting bookings right now.')
      return
    }
    if (!live) {
      toast.error('Voicy has not been published for this business yet.')
      return
    }
    if (targetChannel?.status !== 'active') {
      toast.error(`The ${nextChannel === 'voice' ? 'voice' : 'WhatsApp'} channel is paused for this business.`)
      return
    }
    setCompanyId(target.id)
    setChannel(nextChannel)
    setDoneAppointmentId(null)
    setSessionKey((key) => key + 1)
    setStep('chat')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleConfirmed = (appointmentId: string) => {
    setDoneAppointmentId(appointmentId)
    setStep('done')
    toast.success('Booking confirmed — it is now in the company workspace')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const confirmReset = () => {
    resetDemo()
    setDoneAppointmentId(null)
    setCompanyId(null)
    setStep('choose')
    setSessionKey((key) => key + 1)
    toast.success('Demo reset — sample bookings from this session were cleared')
  }

  const leaveConversation = () => {
    setCompanyId(null)
    setStep('choose')
    setLeaveOpen(false)
  }

  const appointment =
    step === 'done' && doneAppointmentId
      ? db.appointments.find((item) => item.id === doneAppointmentId) ?? null
      : null
  const doneCompany = appointment ? companyById(db, appointment.companyId) : undefined
  const doneAdmin = appointment ? adminsOf(db, appointment.companyId).find((admin) => admin.active) : undefined

  const resetDialog = (
    <ConfirmDialog
      open={resetOpen}
      onOpenChange={setResetOpen}
      title="Reset the demo?"
      description="This clears the bookings, conversations and transcripts created in this demo session from company workspaces so you can run it again. Sample records and staff-created bookings are not touched."
      confirmLabel="Reset demo"
      cancelLabel="Keep demo data"
      destructive
      onConfirm={confirmReset}
    />
  )

  return (
    <div className="flex min-h-svh flex-col bg-background">
      <DemoHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-8 sm:px-8 lg:py-11">
        {step === 'loading' ? (
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4" role="status" aria-live="polite">
            <Waveform bars={24} height={40} className="text-primary" />
            <p className="text-sm text-muted-foreground">Setting up the demo…</p>
          </div>
        ) : step === 'choose' ? (
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-[0.14em] text-terracotta uppercase">
                  Customer demo
                  <SimulatedPill className="normal-case tracking-normal" />
                </p>
                <h1 className="mt-3 text-3xl leading-[1.05] font-medium tracking-[-0.04em] text-balance sm:text-4xl lg:text-[2.9rem]">
                  Talk to Voicy. Pick a sample business.
                </h1>
                <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-muted-foreground text-pretty">
                  Start a simulated call or WhatsApp chat, choose a service and a time, and confirm. Then sign in as that
                  company&apos;s admin to see the booking and transcript land in the workspace.
                </p>
              </div>
              <Button variant="outline" onClick={() => setResetOpen(true)}>
                <RotateCcw aria-hidden />
                Reset demo
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {db.companies.map((item) => (
                <BusinessCard key={item.id} company={item} db={db} onStart={startSession} />
              ))}
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-card px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0 text-terracotta" aria-hidden />
                Every call and message here is simulated. No phone number is dialled and nothing is sent to WhatsApp —
                Voicy is running inside this prototype.
              </p>
              {user ? (
                <p className="shrink-0 text-xs text-muted-foreground">
                  Booking as <span className="font-medium text-foreground">{user.name}</span>
                </p>
              ) : (
                <Button variant="ghost" size="sm" render={<Link href="/login" />}>
                  Sign in to see your name prefilled
                </Button>
              )}
            </div>
          </div>
        ) : step === 'chat' && company ? (
          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-medium tracking-[0.14em] text-terracotta uppercase">
                  Customer demo · {channel === 'voice' ? 'Voice call' : 'WhatsApp'}
                </p>
                <h1 className="mt-2 text-2xl leading-tight font-medium tracking-[-0.035em] text-balance sm:text-3xl">
                  You&apos;re talking to {company.name}.
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground text-pretty">
                  Answer Voicy using the booking form. Each choice appears in the {channel === 'voice' ? 'call transcript' : 'chat'} as a message.
                </p>
              </div>
              <Button variant="outline" onClick={() => setLeaveOpen(true)}>
                <ArrowLeft aria-hidden />
                Leave conversation
              </Button>
            </div>

            <DemoSession
              key={sessionKey}
              company={company}
              channel={channel}
              onConfirmed={handleConfirmed}
              onLeave={() => setLeaveOpen(true)}
            />
          </div>
        ) : step === 'done' && appointment && doneCompany ? (
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
            <section className="rounded-3xl border border-border bg-card p-6 text-center shadow-[0_1px_2px_rgba(36,38,34,0.04)] sm:p-10">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-forest-soft text-primary">
                <Check className="size-7" aria-hidden />
              </span>
              <div className="mt-4 flex justify-center">
                <SimulatedPill label="Simulated booking confirmed" />
              </div>
              <h1 className="mt-3 text-2xl font-medium tracking-[-0.035em] text-balance sm:text-3xl">
                You&apos;re booked at {doneCompany.name}.
              </h1>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground text-pretty">
                Voicy added the appointment to {doneCompany.name}&apos;s calendar and opened a conversation with the full
                transcript in its inbox.
              </p>

              <dl className="mt-7 grid gap-x-6 gap-y-4 rounded-2xl border border-line bg-background p-4 text-left sm:grid-cols-2 sm:p-5">
                <SummaryRow label="Service" value={`${appointment.serviceName} · ${appointment.durationMin} min`} />
                <SummaryRow
                  label="When"
                  value={`${formatDateLong(appointment.date)} · ${formatTimeRange(appointment.time, appointment.durationMin)}`}
                />
                <SummaryRow
                  label="Booked for"
                  value={`${appointment.customerName}${appointment.customerPhone ? ` · ${appointment.customerPhone}` : ''}`}
                />
                <SummaryRow
                  label="Channel"
                  value={appointment.channel === 'voice' ? 'Voice call (simulated)' : 'WhatsApp (simulated)'}
                />
                <SummaryRow label="Reference" value={appointment.reference} mono />
                <SummaryRow label="Status" value="Confirmed" />
              </dl>

              {doneCompany.display.bookingNotice && (
                <p className="mx-auto mt-4 flex max-w-lg items-start justify-center gap-1.5 text-xs leading-relaxed text-muted-foreground">
                  <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {doneCompany.display.bookingNotice}
                </p>
              )}

              <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
                <Button size="lg" onClick={() => setResetOpen(true)}>
                  <RotateCcw aria-hidden />
                  Start a new demo
                </Button>
                <Button size="lg" variant="outline" render={<Link href="/" />}>
                  Back to website
                </Button>
              </div>
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <SectionCard title="Where it shows up" description={`Inside ${doneCompany.name}’s workspace.`}>
                <ul className="flex flex-col gap-3 text-xs leading-relaxed">
                  <li className="flex gap-2.5">
                    <CalendarDays className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      <span className="font-medium">Appointments</span> — {relativeDay(appointment.date)} at{' '}
                      {formatTime(appointment.time)}, confirmed, reference {appointment.reference}.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <Inbox className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      <span className="font-medium">Inbox</span> — a new unread conversation with the{' '}
                      {appointment.channel === 'voice' ? 'call transcript' : 'chat transcript'} and the linked booking.
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <CalendarCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    <span>
                      <span className="font-medium">Dashboard</span> — updated counts and a new entry in recent activity.
                    </span>
                  </li>
                </ul>
              </SectionCard>

              {doneAdmin ? (
                <SectionCard title="See the other side" description="Sign in as the company admin to watch it land.">
                  <div className="rounded-lg border border-line bg-background px-3 py-2.5">
                    <p className="text-sm font-medium">{doneAdmin.name}</p>
                    <p className="text-xs text-muted-foreground">Company admin · {doneCompany.name}</p>
                    <p className="mt-2 font-mono text-[11px] break-all">{doneAdmin.email}</p>
                    <p className="font-mono text-[11px] break-all text-muted-foreground">{doneAdmin.password}</p>
                  </div>
                  <Button variant="outline" size="sm" className="mt-3 w-full" render={<Link href="/login" />}>
                    Open sign in
                    <ArrowRight aria-hidden />
                  </Button>
                  <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                    Demo credentials stored in this browser only. Signing in leaves the customer demo.
                  </p>
                </SectionCard>
              ) : (
                <SectionCard title="Simulated end to end" description="Nothing left this browser.">
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    No call was placed, no WhatsApp message was sent and no payment was taken. The appointment, transcript
                    and activity entry were written to this prototype&apos;s local records.
                    {appointment.date === todayKey() ? ' It is on today’s schedule.' : ''}
                  </p>
                </SectionCard>
              )}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-8 text-center">
            <h1 className="text-xl font-semibold tracking-[-0.02em]">That demo booking is no longer available</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              It may have been cleared when the demo was reset. Start a new demo to book again.
            </p>
            <Button className="mt-5" onClick={() => setStep('choose')}>
              Choose a business
            </Button>
          </div>
        )}
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-5 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Voicy</p>
          <p>Prototype experience · all calls and messages are simulated.</p>
        </div>
      </footer>

      {resetDialog}

      <ConfirmDialog
        open={leaveOpen}
        onOpenChange={setLeaveOpen}
        title="Leave this conversation?"
        description="Nothing has been booked in this conversation yet, so the transcript so far will be cleared."
        confirmLabel="Leave conversation"
        cancelLabel="Keep talking"
        onConfirm={leaveConversation}
      />
    </div>
  )
}
