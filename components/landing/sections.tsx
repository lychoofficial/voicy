import Link from 'next/link'
import {
  ArrowRight,
  CalendarCheck,
  Check,
  MessageCircle,
  PhoneCall,
  Scissors,
  Stethoscope,
  UserRoundCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { VoicyLogo, Waveform } from '@/components/voicy/brand'
import { Pill } from '@/components/voicy/ui'

const STEPS = [
  {
    title: 'A customer reaches out',
    body: 'They call your business number or message your WhatsApp. Voicy picks up on the first ring and greets them by your name.',
    detail: 'Voice or WhatsApp, during or after hours',
  },
  {
    title: 'Voicy handles the request',
    body: 'It answers from your services and policies, finds an open slot, and books it in the same conversation — no phone tag.',
    detail: 'Knows your hours, services and capacity',
  },
  {
    title: 'Your team sees the booking',
    body: 'The appointment and its transcript land in the workspace your staff already use. Anything urgent is handed to a person.',
    detail: 'One shared calendar for every channel',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-end">
          <div>
            <p className="text-xs font-medium tracking-[0.14em] text-terracotta uppercase">How it works</p>
            <h2 className="mt-3 text-3xl font-medium tracking-[-0.035em] text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
              Three steps. No hold music.
            </h2>
          </div>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground text-pretty lg:justify-self-end">
            Voicy sits between your customers and your calendar. It handles the routine requests end to end and knows
            exactly when a conversation needs a human.
          </p>
        </div>

        <div aria-hidden className="relative mt-12 hidden h-8 items-center md:flex">
          <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
          <span className="relative mx-auto flex items-center gap-2 bg-background px-5">
            <Waveform bars={40} height={24} className="text-primary/45" />
          </span>
        </div>

        <ol className="mt-10 grid gap-10 md:mt-8 md:grid-cols-3 md:gap-8">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-t border-border pt-5 md:border-t-0 md:pt-0">
              <span className="font-mono text-xs text-terracotta">{`0${index + 1}`}</span>
              <h3 className="mt-2 text-xl font-medium tracking-[-0.02em] text-balance">{step.title}</h3>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-muted-foreground text-pretty">{step.body}</p>
              <p className="mt-4 flex items-center gap-2 text-xs text-foreground/75">
                <span aria-hidden className="size-1.5 rounded-full bg-primary" />
                {step.detail}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function ClinicVignette() {
  return (
    <div className="rounded-2xl border border-border bg-background p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-medium">
          <span className="flex size-6 items-center justify-center rounded-full bg-forest-soft text-primary">
            <PhoneCall className="size-3" aria-hidden />
          </span>
          Voice · Northside Family Clinic
        </span>
        <Pill tone="outline">Example</Pill>
      </div>
      <div className="mt-4 space-y-1.5 text-[13px] leading-snug">
        <p className="max-w-[88%] rounded-2xl rounded-bl-md border border-border bg-card px-3 py-2">
          Can my son get his school vaccination here?
        </p>
        <p className="ml-auto max-w-[92%] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-primary-foreground">
          Yes. A vaccination appointment takes 20 minutes — tomorrow at 9:30 AM with our nurse. Shall I book it?
        </p>
        <p className="max-w-[45%] rounded-2xl rounded-bl-md border border-border bg-card px-3 py-2">Yes please.</p>
      </div>
      <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-primary/15 bg-forest-soft px-3 py-2.5">
        <CalendarCheck className="size-4 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0">
          <p className="text-xs font-semibold">Vaccination appointment · Tomorrow, 9:30 AM</p>
          <p className="text-[11px] text-muted-foreground">Added to the clinic calendar and inbox</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-terracotta/20 bg-terracotta-soft/60 px-3 py-2.5">
        <UserRoundCheck className="size-4 shrink-0 text-terracotta" aria-hidden />
        <p className="text-[11.5px] leading-snug text-foreground/80">
          Urgent symptoms are handed to a person with the call transcript attached.
        </p>
      </div>
    </div>
  )
}

function SalonVignette() {
  return (
    <div className="rounded-2xl border border-border bg-background p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-xs font-medium">
          <span className="flex size-6 items-center justify-center rounded-full bg-forest-soft text-primary">
            <MessageCircle className="size-3" aria-hidden />
          </span>
          WhatsApp · Lumen Hair Studio
        </span>
        <Pill tone="outline">Example</Pill>
      </div>
      <div className="mt-4 space-y-1.5 text-[13px] leading-snug">
        <p className="max-w-[88%] rounded-2xl rounded-bl-md border border-border bg-card px-3 py-2">
          I&apos;ve never coloured my hair. Could I book a root touch-up?
        </p>
        <p className="ml-auto max-w-[92%] rounded-2xl rounded-br-md bg-primary px-3 py-2 text-primary-foreground">
          For a first colour service we start with a 30-minute colour consultation, including a patch test. I have
          Saturday at 11:00 AM.
        </p>
        <p className="max-w-[50%] rounded-2xl rounded-bl-md border border-border bg-card px-3 py-2">Book it, please.</p>
      </div>
      <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-primary/15 bg-forest-soft px-3 py-2.5">
        <CalendarCheck className="size-4 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0">
          <p className="text-xs font-semibold">Colour consultation · Saturday, 11:00 AM</p>
          <p className="text-[11px] text-muted-foreground">Patch test policy included in the confirmation</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2.5 rounded-xl border border-terracotta/20 bg-terracotta-soft/60 px-3 py-2.5">
        <UserRoundCheck className="size-4 shrink-0 text-terracotta" aria-hidden />
        <p className="text-[11.5px] leading-snug text-foreground/80">
          A request for a specific stylist is flagged for the studio team to confirm.
        </p>
      </div>
    </div>
  )
}

const CLINIC_POINTS = [
  'New patient, follow-up, vaccination and travel bookings',
  'Opening hours, parking and what-to-bring questions',
  'Urgent symptoms handed to a nurse or GP immediately',
]

const SALON_POINTS = [
  'Cuts, colour, touch-ups and blow-dries in the right time slot',
  'Patch test and late-cancellation policies explained up front',
  'Stylist requests and changes flagged to the studio team',
]

export function UseCases() {
  return (
    <section id="product" className="scroll-mt-20 border-t border-border">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-24">
        <div className="max-w-3xl">
          <p className="text-xs font-medium tracking-[0.14em] text-terracotta uppercase">Use cases</p>
          <h2 className="mt-3 text-3xl font-medium tracking-[-0.035em] text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.08]">
            Built for the front desk you actually run.
          </h2>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground text-pretty">
            A clinic and a salon do not work the same way. Voicy is configured per business — its services, hours,
            booking rules and handoff triggers are yours to set.
          </p>
        </div>

        <div className="mt-12 space-y-8">
          <article className="grid gap-8 rounded-3xl border border-border bg-card p-6 sm:p-9 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:gap-12 lg:p-11">
            <div>
              <span className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-primary uppercase">
                <Stethoscope className="size-4" aria-hidden />
                Clinics
              </span>
              <h3 className="mt-4 text-2xl font-medium tracking-[-0.03em] text-balance sm:text-[2rem] sm:leading-[1.12]">
                The phone stops interrupting patient care.
              </h3>
              <p className="mt-3 max-w-lg text-[0.95rem] leading-relaxed text-muted-foreground text-pretty">
                Reception is busy with the person in front of them. Voicy answers the overflow, books the right visit
                length, and knows which questions belong to a clinician.
              </p>
              <ul className="mt-5 space-y-2.5">
                {CLINIC_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[0.9rem] leading-relaxed">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-forest-soft text-primary">
                      <Check className="size-2.5" aria-hidden />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                href="/demo"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Try a clinic demo
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <ClinicVignette />
          </article>

          <article className="grid gap-8 rounded-3xl border border-border bg-card p-6 sm:p-9 lg:grid-cols-[0.98fr_1.02fr] lg:items-center lg:gap-12 lg:p-11">
            <div className="lg:order-2">
              <span className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.14em] text-primary uppercase">
                <Scissors className="size-4" aria-hidden />
                Salons
              </span>
              <h3 className="mt-4 text-2xl font-medium tracking-[-0.03em] text-balance sm:text-[2rem] sm:leading-[1.12]">
                Every missed call is a chair left empty.
              </h3>
              <p className="mt-3 max-w-lg text-[0.95rem] leading-relaxed text-muted-foreground text-pretty">
                Voicy answers while your hands are in someone&apos;s hair. It explains the patch test, books the right
                service length, and passes stylist requests to the studio floor.
              </p>
              <ul className="mt-5 space-y-2.5">
                {SALON_POINTS.map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[0.9rem] leading-relaxed">
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-forest-soft text-primary">
                      <Check className="size-2.5" aria-hidden />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <Link
                href="/demo"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
              >
                Try a salon demo
                <ArrowRight className="size-4" aria-hidden />
              </Link>
            </div>
            <div className="lg:order-1">
              <SalonVignette />
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}

export function FinalCta() {
  return (
    <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 lg:pb-24">
      <div className="relative overflow-hidden rounded-[2rem] bg-primary px-7 py-12 text-primary-foreground sm:px-12 lg:px-16 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-[0.14em] text-primary-foreground/60 uppercase">Try Voicy</p>
            <h2 className="mt-3 text-3xl font-medium tracking-[-0.035em] text-balance sm:text-4xl lg:text-[2.85rem] lg:leading-[1.06]">
              Give your front desk a second pair of hands.
            </h2>
            <p className="mt-4 text-[0.98rem] leading-relaxed text-primary-foreground/75 text-pretty">
              Pick a sample clinic or salon, choose a call or a WhatsApp chat, and book an appointment. Then see it
              appear in that business&apos;s workspace.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                size="lg"
                className="h-11 rounded-full bg-background px-6 text-[0.95rem] text-foreground hover:bg-background/90"
                render={<Link href="/demo" />}
              >
                Try demo
                <ArrowRight className="size-4" aria-hidden />
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-11 rounded-full border-primary-foreground/25 bg-transparent px-6 text-[0.95rem] text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
                render={<Link href="/login" />}
              >
                Sign in
              </Button>
            </div>
          </div>
          <div className="flex flex-col items-center gap-4 lg:items-end">
            <Waveform bars={22} height={96} className="text-primary-foreground/35" />
            <p className="text-xs text-primary-foreground/55">This is what answering sounds like.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="flex flex-col gap-7 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <VoicyLogo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Every call. Every chat. One receptionist.
            </p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-2.5 text-sm text-muted-foreground sm:flex sm:flex-wrap sm:gap-x-8">
            <Link href="/#product" className="transition-colors hover:text-foreground">
              Product
            </Link>
            <Link href="/#how-it-works" className="transition-colors hover:text-foreground">
              How It Works
            </Link>
            <Link href="/login" className="transition-colors hover:text-foreground">
              Sign In
            </Link>
            <Link href="/demo" className="transition-colors hover:text-foreground">
              Try demo
            </Link>
          </nav>
        </div>
        <div className="mt-9 flex flex-col gap-2 border-t border-line pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>Voicy</p>
          <p>Prototype experience. Calls and messages are simulated.</p>
        </div>
      </div>
    </footer>
  )
}
