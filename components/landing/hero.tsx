import Link from 'next/link'
import { ArrowRight, CalendarCheck, Info, MessageCircle, PhoneCall } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LiveDot, Waveform } from '@/components/voicy/brand'

function CallPanel() {
  return (
    <div className="relative w-[91%] rounded-[1.5rem] border border-primary bg-primary p-5 pb-7 text-primary-foreground shadow-[0_28px_60px_-32px_rgba(32,61,50,0.75)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary-foreground/10 text-[11px] font-semibold tracking-wide">
            NF
          </span>
          <div>
            <p className="text-[0.83rem] leading-tight font-medium">Northside Family Clinic</p>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-primary-foreground/65">
              <LiveDot className="text-primary-foreground" />
              Incoming call · Voicy answering
            </p>
          </div>
        </div>
        <span className="rounded-full border border-primary-foreground/20 px-2 py-0.5 font-mono text-[11px] text-primary-foreground/80">
          0:42
        </span>
      </div>

      <div className="flex items-center justify-center py-5">
        <Waveform bars={30} height={46} className="w-full text-primary-foreground/90" />
      </div>

      <div className="rounded-xl bg-primary-foreground/[0.07] px-3 py-2.5">
        <p className="text-[10px] font-medium tracking-[0.16em] text-primary-foreground/50 uppercase">Caller</p>
        <p className="mt-1 text-[0.85rem] leading-relaxed text-primary-foreground/90">
          {'\u201cI\u2019d like to book a follow-up for Friday.\u201d'}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between text-[11px] text-primary-foreground/60">
        <span>Voice · Simulated</span>
        <span>Handoff ready</span>
      </div>
    </div>
  )
}

function WhatsAppCard() {
  return (
    <div className="relative z-10 -mt-5 ml-auto w-[93%] rounded-2xl border border-border bg-card p-4 shadow-[0_18px_40px_-28px_rgba(36,38,34,0.4)] sm:w-[86%]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-forest-soft text-primary">
            <MessageCircle className="size-3.5" aria-hidden />
          </span>
          <div className="leading-tight">
            <p className="text-[0.78rem] font-medium">WhatsApp</p>
            <p className="text-[11px] text-muted-foreground">Lumen Hair Studio · 10:24</p>
          </div>
        </div>
        <span className="text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">Simulated</span>
      </div>
      <div className="mt-3 space-y-1.5">
        <p className="max-w-[88%] rounded-2xl rounded-bl-md bg-secondary px-3 py-2 text-[13px] leading-snug">
          Hi! Anything tomorrow for a root touch-up?
        </p>
        <p className="ml-auto max-w-[90%] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-[13px] leading-snug text-primary-foreground">
          Yes — 12:30 PM with Sofia. Shall I book it?
        </p>
        <p className="max-w-[45%] rounded-2xl rounded-bl-md bg-secondary px-3 py-2 text-[13px] leading-snug">
          Perfect.
        </p>
      </div>
    </div>
  )
}

function BookingCard() {
  return (
    <div className="relative z-20 -mt-3.5 flex w-[90%] items-center gap-3 rounded-2xl border border-border bg-card p-3.5 shadow-[0_20px_44px_-26px_rgba(36,38,34,0.45)] sm:w-[84%]">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-forest-soft text-primary">
        <CalendarCheck className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[0.82rem] font-semibold">Appointment confirmed</p>
        <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
          Follow-up visit · Fri, 9:30 AM · Maya R.
        </p>
      </div>
      <span className="hidden font-mono text-[10px] text-muted-foreground sm:inline">VC-1247</span>
    </div>
  )
}

export function Hero() {
  return (
    <section className="relative">
      <div className="mx-auto max-w-7xl px-5 pt-12 pb-14 sm:px-8 lg:pt-20 lg:pb-20">
        <div className="grid gap-14 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:items-center lg:gap-12">
          <div className="max-w-2xl">
            <h1 className="animate-rise mt-6 text-[2.65rem] leading-[1.02] font-medium tracking-[-0.045em] text-balance sm:text-6xl lg:text-[3.8rem] xl:text-[4.3rem]" style={{ animationDelay: '60ms' }}>
              <span className="block">Every call.</span>
              <span className="block">Every chat.</span>
              <span className="block text-primary">One receptionist.</span>
            </h1>
            <p className="animate-rise mt-6 max-w-md text-lg leading-relaxed text-muted-foreground text-pretty" style={{ animationDelay: '130ms' }}>
              Voicy answers inquiries, books appointments, and keeps your team updated.
            </p>
            <div className="animate-rise mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: '200ms' }}>
              <Button size="lg" className="h-11 rounded-full px-6 text-[0.95rem]" render={<Link href="/demo" />}>
                Try demo
                <ArrowRight className="size-4" aria-hidden />
              </Button>
              <Button size="lg" variant="outline" className="h-11 rounded-full px-6 text-[0.95rem]" render={<Link href="/login" />}>
                Sign in
              </Button>
            </div>
            <p className="animate-rise mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted-foreground" style={{ animationDelay: '260ms' }}>
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              Every call and message in the demo is simulated. No phone number or setup needed.
            </p>
          </div>

          <div className="animate-rise relative mx-auto w-full max-w-[500px] lg:mx-0 lg:justify-self-end" style={{ animationDelay: '180ms' }}>
            <div className="relative">
              <CallPanel />
              <WhatsAppCard />
              <BookingCard />
            </div>
          </div>
        </div>
      </div>

      <div className="border-y border-border">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-3 px-5 py-4 text-[13px] text-muted-foreground sm:px-8 lg:grid-cols-4">
          <li className="flex items-center gap-2">
            <PhoneCall className="size-3.5 shrink-0 text-primary" aria-hidden />
            Answers calls on the first ring
          </li>
          <li className="flex items-center gap-2">
            <MessageCircle className="size-3.5 shrink-0 text-primary" aria-hidden />
            Replies on WhatsApp
          </li>
          <li className="flex items-center gap-2">
            <CalendarCheck className="size-3.5 shrink-0 text-primary" aria-hidden />
            Books into one shared calendar
          </li>
          <li className="flex items-center gap-2">
            <Waveform bars={7} height={14} active={false} className="text-primary" />
            Hands urgent issues to your team
          </li>
        </ul>
      </div>
    </section>
  )
}
