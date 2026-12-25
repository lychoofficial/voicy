'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Check, Save } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { initialsOf } from '@/components/voicy/app-shell'
import { Field, InlineAlert, PageHeader, Pill, SectionCard } from '@/components/voicy/ui'
import { dateKey, formatDateMedium, formatTimestamp } from '@/lib/date'
import { companyById } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import { ROLE_LABEL } from '@/lib/types'

export default function ProfilePage() {
  const { db, user, updateProfile } = useVoicy()
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [phone, setPhone] = useState(user?.phone ?? '')
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    setName(user.name)
    setEmail(user.email)
    setPhone(user.phone)
  }, [user?.id])

  if (!user) return null

  const company = companyById(db, user.companyId)
  const dirty = name !== user.name || email !== user.email || phone !== user.phone

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const next: { name?: string; email?: string } = {}
    if (name.trim().length < 2) next.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    const result = updateProfile({ name, email, phone })
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success('Profile updated')
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Profile"
        description="Your name and contact details. Changes apply to your sign-in and to how your name appears on bookings and replies."
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <SectionCard title="Your details" description="Used for your account and staff activity.">
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            <Field label="Full name" htmlFor="profile-name" error={errors.name}>
              <Input
                id="profile-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setErrors((prev) => ({ ...prev, name: undefined }))
                  setError(null)
                }}
                autoComplete="name"
                className="h-9 bg-card"
              />
            </Field>
            <Field label="Email address" htmlFor="profile-email" error={errors.email} hint="You will use this email the next time you sign in.">
              <Input
                id="profile-email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setErrors((prev) => ({ ...prev, email: undefined }))
                  setError(null)
                }}
                autoComplete="email"
                className="h-9 bg-card"
              />
            </Field>
            <Field label="Phone number" htmlFor="profile-phone" hint="Optional. Visible to the platform team only.">
              <Input
                id="profile-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel"
                placeholder="(555) 014-0000"
                className="h-9 bg-card"
              />
            </Field>

            {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

            <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                {dirty ? 'You have unsaved changes.' : 'All changes saved.'}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!dirty}
                  onClick={() => {
                    setName(user.name)
                    setEmail(user.email)
                    setPhone(user.phone)
                    setErrors({})
                    setError(null)
                  }}
                >
                  Reset
                </Button>
                <Button type="submit" disabled={!dirty}>
                  <Save aria-hidden />
                  Save changes
                </Button>
              </div>
            </div>
          </form>
        </SectionCard>

        <SectionCard title="Account" description="Your workspace membership.">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-forest-soft text-sm font-semibold text-primary">
              {initialsOf(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <dl className="mt-5 flex flex-col gap-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Role</dt>
              <dd className="font-medium">{ROLE_LABEL[user.role]}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Company</dt>
              <dd className="truncate text-right font-medium">{company?.name ?? 'Unassigned'}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Status</dt>
              <dd>
                <Pill tone="forest" icon={Check}>
                  Active
                </Pill>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Member since</dt>
              <dd>{formatDateMedium(dateKey(new Date(user.createdAt)))}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Last sign-in</dt>
              <dd className="text-right text-xs">{user.lastLoginAt ? formatTimestamp(user.lastLoginAt) : 'This session'}</dd>
            </div>
          </dl>

          <p className="mt-5 rounded-lg border border-line bg-background px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            Sign-in here is demo-only and stored in your browser. Role and company assignments are managed by a
            platform admin.
          </p>
        </SectionCard>
      </div>
    </div>
  )
}
