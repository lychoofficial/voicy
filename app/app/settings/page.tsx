'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Check, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Field, InlineAlert, PageHeader, SectionCard } from '@/components/voicy/ui'
import { formatTime } from '@/lib/date'
import { companyById } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import { WEEKDAY_LABEL, type UserPreferences } from '@/lib/types'

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

export default function AdminSettingsPage() {
  const { db, user, updateCompanyDisplay, updatePreferences } = useVoicy()
  const company = companyById(db, user?.companyId)

  const [greeting, setGreeting] = useState(company?.display.greeting ?? '')
  const [bookingNotice, setBookingNotice] = useState(company?.display.bookingNotice ?? '')
  const [notifyEmail, setNotifyEmail] = useState(company?.display.notifyEmail ?? '')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!company) return
    setGreeting(company.display.greeting)
    setBookingNotice(company.display.bookingNotice)
    setNotifyEmail(company.display.notifyEmail)
  }, [company?.id])

  if (!user || !company) return null

  const dirty =
    greeting !== company.display.greeting ||
    bookingNotice !== company.display.bookingNotice ||
    notifyEmail !== company.display.notifyEmail

  const handleSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (greeting.trim().length < 5) {
      setError('Add a greeting of at least 5 characters.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notifyEmail.trim())) {
      setError('Enter a valid notification email address.')
      return
    }
    const result = updateCompanyDisplay(company.id, { greeting, bookingNotice, notifyEmail })
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success('Company display settings saved')
  }

  const togglePreference = (key: keyof UserPreferences, label: string) => (checked: boolean) => {
    const result = updatePreferences({ [key]: checked })
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(`${label} ${checked ? 'turned on' : 'turned off'}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Settings"
        description="Basic preferences and the company details customers see. Agent prompts, channels and integrations are managed by the Voicy platform team."
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
        <div className="flex flex-col gap-5">
          <SectionCard
            title="Company display"
            description={`What customers see when Voicy answers for ${company.name}.`}
          >
            <form onSubmit={handleSave} noValidate className="flex flex-col gap-4">
              <Field
                label="Greeting"
                htmlFor="settings-greeting"
                hint="Used when Voicy answers a call or opens a WhatsApp chat."
              >
                <Textarea
                  id="settings-greeting"
                  value={greeting}
                  onChange={(event) => {
                    setGreeting(event.target.value)
                    setError(null)
                  }}
                  rows={2}
                  maxLength={220}
                  className="bg-card"
                />
              </Field>
              <Field
                label="Booking notice"
                htmlFor="settings-notice"
                hint="Included with every confirmation Voicy sends."
              >
                <Textarea
                  id="settings-notice"
                  value={bookingNotice}
                  onChange={(event) => setBookingNotice(event.target.value)}
                  rows={2}
                  maxLength={220}
                  placeholder="e.g. Please arrive ten minutes early and bring a photo ID."
                  className="bg-card"
                />
              </Field>
              <Field label="Front desk notification email" htmlFor="settings-notify" hint="Where new bookings and handoffs are sent.">
                <Input
                  id="settings-notify"
                  type="email"
                  inputMode="email"
                  value={notifyEmail}
                  onChange={(event) => {
                    setNotifyEmail(event.target.value)
                    setError(null)
                  }}
                  className="h-9 bg-card"
                />
              </Field>

              {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

              <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">{dirty ? 'You have unsaved changes.' : 'All changes saved.'}</p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!dirty}
                    onClick={() => {
                      setGreeting(company.display.greeting)
                      setBookingNotice(company.display.bookingNotice)
                      setNotifyEmail(company.display.notifyEmail)
                      setError(null)
                    }}
                  >
                    Reset
                  </Button>
                  <Button type="submit" disabled={!dirty}>
                    <Save aria-hidden />
                    Save display settings
                  </Button>
                </div>
              </div>
            </form>
          </SectionCard>

          <SectionCard title="Business hours" description="Shown to customers and used when Voicy offers appointment slots.">
            <dl className="divide-y divide-line">
              {DAY_ORDER.map((day) => {
                const hours = company.hours[day]
                return (
                  <div key={day} className="flex items-center justify-between gap-4 py-2 text-sm first:pt-0 last:pb-0">
                    <dt className="text-muted-foreground">{WEEKDAY_LABEL[day]}</dt>
                    <dd className={hours ? 'font-medium' : 'text-muted-foreground'}>
                      {hours ? `${formatTime(hours.open)} – ${formatTime(hours.close)}` : 'Closed'}
                    </dd>
                  </div>
                )
              })}
            </dl>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Need different hours? Ask your Voicy platform team contact. Hours are changed with your agent settings so
              bookings and answers always match.
            </p>
          </SectionCard>
        </div>

        <SectionCard title="Your notifications" description="These preferences belong to your account only.">
          <div className="flex flex-col gap-4">
            {(
              [
                {
                  key: 'bookingAlerts' as const,
                  label: 'New booking alerts',
                  description: `Email ${notifyEmail || 'the front desk'} whenever Voicy, the demo or staff book an appointment.`,
                },
                {
                  key: 'handoffAlerts' as const,
                  label: 'Handoff alerts',
                  description: 'Email me as soon as Voicy hands a conversation to a person.',
                },
                {
                  key: 'dailyDigest' as const,
                  label: 'Daily schedule digest',
                  description: 'One email each evening with tomorrow’s appointments.',
                },
              ]
            ).map((item) => (
              <div key={item.key} className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.label}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                </div>
                <Switch
                  checked={user.preferences[item.key]}
                  onCheckedChange={togglePreference(item.key, item.label)}
                  aria-label={item.label}
                />
              </div>
            ))}
          </div>
          <p className="mt-5 flex items-start gap-2 rounded-lg border border-line bg-background px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            <Check className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
            Prototype note: these toggles are saved on your account in this browser. Email delivery is not connected.
          </p>
        </SectionCard>
      </div>
    </div>
  )
}
