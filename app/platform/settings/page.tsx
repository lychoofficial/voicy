'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ChevronRight, Save, Store } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import {
  EmptyState,
  Field,
  InlineAlert,
  PageHeader,
  Pill,
  SectionCard,
} from '@/components/voicy/ui'
import { formatTime } from '@/lib/date'
import { agentOf, companyById } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import { WEEKDAY_LABEL } from '@/lib/types'
import { cn } from '@/lib/utils'

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
]
const TZ_ITEMS = TIMEZONES.map((tz) => ({ value: tz, label: tz.replace('_', ' ') }))
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

type Tab = 'platform' | 'company'

export default function PlatformSettingsPage() {
  const { db, updatePlatformSettings, updateCompanyDisplay } = useVoicy()
  const { scopedCompanyId } = usePlatformScope()
  const settings = db.platformSettings

  const [tab, setTab] = useState<Tab>('platform')

  // Platform-wide form
  const [name, setName] = useState('')
  const [supportEmail, setSupportEmail] = useState('')
  const [timezone, setTimezone] = useState(TIMEZONES[0])
  const [duration, setDuration] = useState(30)
  const [capacity, setCapacity] = useState(2)
  const [allowSignup, setAllowSignup] = useState(true)
  const [notice, setNotice] = useState('')
  const [platformError, setPlatformError] = useState<string | null>(null)

  // Company settings form
  const [companyId, setCompanyId] = useState(
    () => scopedCompanyId ?? db.companies.find((company) => company.active)?.id ?? db.companies[0]?.id ?? '',
  )
  const [greeting, setGreeting] = useState('')
  const [bookingNotice, setBookingNotice] = useState('')
  const [notifyEmail, setNotifyEmail] = useState('')
  const [companyTimezone, setCompanyTimezone] = useState(TIMEZONES[0])
  const [companyError, setCompanyError] = useState<string | null>(null)

  useEffect(() => {
    setName(settings.name)
    setSupportEmail(settings.supportEmail)
    setTimezone(settings.timezone)
    setDuration(settings.defaultBookingDurationMin)
    setCapacity(settings.defaultCapacityPerSlot)
    setAllowSignup(settings.allowCustomerSignup)
    setNotice(settings.maintenanceNotice)
    setPlatformError(null)
  }, [
    settings.name,
    settings.supportEmail,
    settings.timezone,
    settings.defaultBookingDurationMin,
    settings.defaultCapacityPerSlot,
    settings.allowCustomerSignup,
    settings.maintenanceNotice,
  ])

  useEffect(() => {
    if (scopedCompanyId) setCompanyId(scopedCompanyId)
  }, [scopedCompanyId])

  const selectedCompany = companyById(db, companyId) ?? db.companies[0]
  const selectedAgent = selectedCompany ? agentOf(db, selectedCompany.id) : undefined

  useEffect(() => {
    if (!selectedCompany) return
    setGreeting(selectedCompany.display.greeting)
    setBookingNotice(selectedCompany.display.bookingNotice)
    setNotifyEmail(selectedCompany.display.notifyEmail)
    setCompanyTimezone(selectedCompany.display.timezone)
    setCompanyError(null)
  }, [
    selectedCompany?.id,
    selectedCompany?.display.greeting,
    selectedCompany?.display.bookingNotice,
    selectedCompany?.display.notifyEmail,
    selectedCompany?.display.timezone,
  ])

  const companyItems = useMemo(
    () => db.companies.map((company) => ({ value: company.id, label: company.name })),
    [db.companies],
  )

  const platformDirty =
    name !== settings.name ||
    supportEmail !== settings.supportEmail ||
    timezone !== settings.timezone ||
    duration !== settings.defaultBookingDurationMin ||
    capacity !== settings.defaultCapacityPerSlot ||
    allowSignup !== settings.allowCustomerSignup ||
    notice !== settings.maintenanceNotice

  const companyDirty = selectedCompany
    ? greeting !== selectedCompany.display.greeting ||
      bookingNotice !== selectedCompany.display.bookingNotice ||
      notifyEmail !== selectedCompany.display.notifyEmail ||
      companyTimezone !== selectedCompany.display.timezone
    : false

  const savePlatform = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setPlatformError(null)
    const result = updatePlatformSettings({
      name,
      supportEmail,
      timezone,
      defaultBookingDurationMin: duration,
      defaultCapacityPerSlot: capacity,
      allowCustomerSignup: allowSignup,
      maintenanceNotice: notice,
    })
    if (!result.ok) {
      setPlatformError(result.error)
      return
    }
    toast.success('Platform settings saved')
  }

  const saveCompany = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!selectedCompany) return
    setCompanyError(null)
    if (greeting.trim().length < 5) {
      setCompanyError('Add a greeting of at least 5 characters.')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(notifyEmail.trim())) {
      setCompanyError('Enter a valid notification email address.')
      return
    }
    const result = updateCompanyDisplay(selectedCompany.id, {
      greeting,
      bookingNotice,
      notifyEmail,
      timezone: companyTimezone,
    })
    if (!result.ok) {
      setCompanyError(result.error)
      return
    }
    toast.success(`Settings saved for ${selectedCompany.name}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Platform Settings"
        description="Two levels of settings live here: platform-wide defaults that apply across Voicy, and company settings that belong to a single business. Each card states which one you are changing."
      />

      <div className="inline-flex w-fit rounded-lg bg-muted p-0.5" role="group" aria-label="Settings level">
        {(
          [
            { value: 'platform', label: 'Platform-wide' },
            { value: 'company', label: 'Company settings' },
          ] as const
        ).map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={tab === option.value}
            onClick={() => setTab(option.value)}
            className={cn(
              'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
              tab === option.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      {tab === 'platform' ? (
        <form onSubmit={savePlatform} noValidate className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          <div className="flex flex-col gap-5">
            <SectionCard
              title="Platform-wide settings"
              description="Apply to the whole of Voicy and every company on it."
              actions={<Pill tone="neutral">Scope: whole platform</Pill>}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Platform name" htmlFor="platform-name">
                  <Input
                    id="platform-name"
                    value={name}
                    onChange={(event) => {
                      setName(event.target.value)
                      setPlatformError(null)
                    }}
                    className="h-9 bg-card"
                    autoComplete="off"
                  />
                </Field>
                <Field label="Support email" htmlFor="platform-support" hint="Shown to blocked admins and on help pages.">
                  <Input
                    id="platform-support"
                    type="email"
                    inputMode="email"
                    value={supportEmail}
                    onChange={(event) => {
                      setSupportEmail(event.target.value)
                      setPlatformError(null)
                    }}
                    className="h-9 bg-card"
                    autoComplete="off"
                  />
                </Field>
                <Field label="Default timezone" htmlFor="platform-timezone" hint="Applied to new companies. Existing companies keep their own.">
                  <Select items={TZ_ITEMS} value={timezone} onValueChange={(value) => setTimezone((value as string) ?? TIMEZONES[0])}>
                    <SelectTrigger id="platform-timezone" className="h-9 w-full bg-card" aria-label="Default timezone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TZ_ITEMS.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Default booking duration (minutes)" htmlFor="platform-duration" hint="Inherited by new agents.">
                  <Input
                    id="platform-duration"
                    type="number"
                    min={10}
                    max={240}
                    step={5}
                    value={duration}
                    onChange={(event) => {
                      setDuration(Number(event.target.value))
                      setPlatformError(null)
                    }}
                    className="h-9 bg-card"
                  />
                </Field>
                <Field label="Default capacity per slot" htmlFor="platform-capacity" hint="Inherited by new agents.">
                  <Input
                    id="platform-capacity"
                    type="number"
                    min={1}
                    max={20}
                    value={capacity}
                    onChange={(event) => {
                      setCapacity(Number(event.target.value))
                      setPlatformError(null)
                    }}
                    className="h-9 bg-card"
                  />
                </Field>
                <div className="flex items-start justify-between gap-4 rounded-lg border border-line bg-background px-3 py-2.5 sm:col-span-2">
                  <div>
                    <p className="text-sm font-medium">Allow public customer signup</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      When off, /signup shows a paused message. Existing customers can still sign in and use the demo,
                      and guests can still use the demo from the landing page.
                    </p>
                  </div>
                  <Switch
                    checked={allowSignup}
                    onCheckedChange={(checked) => {
                      setAllowSignup(!!checked)
                      setPlatformError(null)
                    }}
                    aria-label="Allow public customer signup"
                  />
                </div>
                <Field
                  label="Platform notice"
                  htmlFor="platform-notice"
                  hint="Shown as a banner on the sign-in and sign-up screens. Leave empty to hide it."
                  className="sm:col-span-2"
                >
                  <Textarea
                    id="platform-notice"
                    value={notice}
                    onChange={(event) => setNotice(event.target.value)}
                    rows={2}
                    maxLength={240}
                    placeholder="e.g. Planned maintenance on Sunday 02:00–04:00 UTC."
                    className="bg-card"
                  />
                </Field>
              </div>

              {platformError && <InlineAlert tone="terracotta" className="mt-4">{platformError}</InlineAlert>}

              <div className="mt-5 flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">{platformDirty ? 'You have unsaved platform changes.' : 'All platform changes saved.'}</p>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!platformDirty}
                    onClick={() => {
                      setName(settings.name)
                      setSupportEmail(settings.supportEmail)
                      setTimezone(settings.timezone)
                      setDuration(settings.defaultBookingDurationMin)
                      setCapacity(settings.defaultCapacityPerSlot)
                      setAllowSignup(settings.allowCustomerSignup)
                      setNotice(settings.maintenanceNotice)
                      setPlatformError(null)
                    }}
                  >
                    Reset
                  </Button>
                  <Button type="submit" disabled={!platformDirty}>
                    <Save aria-hidden />
                    Save platform settings
                  </Button>
                </div>
              </div>
            </SectionCard>
          </div>

          <SectionCard title="What these affect" description="A quick map of platform-wide settings.">
            <ul className="flex flex-col gap-3 text-xs leading-relaxed text-muted-foreground">
              <li>
                <span className="font-medium text-foreground">New companies</span> inherit the default duration,
                capacity and timezone. Existing companies and agents are not changed.
              </li>
              <li>
                <span className="font-medium text-foreground">Customer signup</span> controls the public{' '}
                <span className="font-mono text-[11px]">/signup</span> page only. Admin accounts are always created
                here.
              </li>
              <li>
                <span className="font-medium text-foreground">Platform notice</span> appears above the sign-in and
                sign-up forms.
              </li>
              <li>
                Company-level details — greeting, booking notice, notification email, timezone, hours — live under
                Company settings.
              </li>
            </ul>
          </SectionCard>
        </form>
      ) : (
        <form onSubmit={saveCompany} noValidate className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
          {!selectedCompany ? (
            <SectionCard className="lg:col-span-2">
              <EmptyState
                icon={Store}
                title="No companies yet"
                description="Create a company to manage its display settings."
                action={<Button render={<Link href="/platform/companies" />}>Go to companies</Button>}
              />
            </SectionCard>
          ) : (
            <>
              <SectionCard
                title="Company display settings"
                description="Belong to one company. The same fields are available to that company’s admin in their Settings page."
                actions={<Pill tone="terracotta">Scope: one company</Pill>}
              >
                <div className="max-w-sm">
                  <Field label="Company" htmlFor="settings-company" hint="Switching company discards unsaved edits.">
                    <Select items={companyItems} value={selectedCompany.id} onValueChange={(value) => setCompanyId((value as string) ?? selectedCompany.id)}>
                      <SelectTrigger id="settings-company" className="h-9 w-full bg-card" aria-label="Company">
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
                  </Field>
                </div>

                <div className="mt-5 grid gap-4">
                  <Field label="Greeting" htmlFor="company-greeting" hint="First line customers hear on a call or read on WhatsApp.">
                    <Textarea
                      id="company-greeting"
                      value={greeting}
                      onChange={(event) => {
                        setGreeting(event.target.value)
                        setCompanyError(null)
                      }}
                      rows={2}
                      maxLength={220}
                      className="bg-card"
                    />
                  </Field>
                  <Field label="Booking notice" htmlFor="company-notice" hint="Included with confirmations Voicy sends.">
                    <Textarea
                      id="company-notice"
                      value={bookingNotice}
                      onChange={(event) => setBookingNotice(event.target.value)}
                      rows={2}
                      maxLength={220}
                      className="bg-card"
                    />
                  </Field>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Front desk notification email" htmlFor="company-notify">
                      <Input
                        id="company-notify"
                        type="email"
                        inputMode="email"
                        value={notifyEmail}
                        onChange={(event) => {
                          setNotifyEmail(event.target.value)
                          setCompanyError(null)
                        }}
                        className="h-9 bg-card"
                        autoComplete="off"
                      />
                    </Field>
                    <Field label="Timezone" htmlFor="company-timezone">
                      <Select items={TZ_ITEMS} value={companyTimezone} onValueChange={(value) => setCompanyTimezone((value as string) ?? TIMEZONES[0])}>
                        <SelectTrigger id="company-timezone" className="h-9 w-full bg-card" aria-label="Company timezone">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TZ_ITEMS.map((item) => (
                            <SelectItem key={item.value} value={item.value}>
                              {item.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                </div>

                {companyError && <InlineAlert tone="terracotta" className="mt-4">{companyError}</InlineAlert>}

                <div className="mt-5 flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    {companyDirty ? `Unsaved changes for ${selectedCompany.name}.` : `Saved for ${selectedCompany.name}.`}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={!companyDirty}
                      onClick={() => {
                        setGreeting(selectedCompany.display.greeting)
                        setBookingNotice(selectedCompany.display.bookingNotice)
                        setNotifyEmail(selectedCompany.display.notifyEmail)
                        setCompanyTimezone(selectedCompany.display.timezone)
                        setCompanyError(null)
                      }}
                    >
                      Reset
                    </Button>
                    <Button type="submit" disabled={!companyDirty}>
                      <Save aria-hidden />
                      Save company settings
                    </Button>
                  </div>
                </div>
              </SectionCard>

              <div className="flex flex-col gap-5">
                <SectionCard title="Business hours" description="Set with the company’s AI agent, not here.">
                  <dl className="divide-y divide-line">
                    {DAY_ORDER.map((day) => {
                      const hours = selectedCompany.hours[day]
                      return (
                        <div key={day} className="flex items-center justify-between gap-3 py-2 text-xs first:pt-0 last:pb-0">
                          <dt className="text-muted-foreground">{WEEKDAY_LABEL[day]}</dt>
                          <dd className={hours ? 'font-medium' : 'text-muted-foreground'}>
                            {hours ? `${formatTime(hours.open)} – ${formatTime(hours.close)}` : 'Closed'}
                          </dd>
                        </div>
                      )
                    })}
                  </dl>
                  {selectedAgent ? (
                    <Button variant="outline" size="sm" className="mt-4 w-full" render={<Link href={`/platform/agents/${selectedAgent.id}`} />}>
                      Edit hours in agent settings
                      <ChevronRight aria-hidden />
                    </Button>
                  ) : (
                    <p className="mt-4 text-xs text-muted-foreground">This company has no agent yet.</p>
                  )}
                </SectionCard>

                <SectionCard title="Company record" description="Admins, channels, bookings and transcripts.">
                  <Button variant="outline" size="sm" className="w-full" render={<Link href={`/platform/companies/${selectedCompany.id}`} />}>
                    Open {selectedCompany.name}
                    <ChevronRight aria-hidden />
                  </Button>
                </SectionCard>
              </div>
            </>
          )}
        </form>
      )}
    </div>
  )
}
