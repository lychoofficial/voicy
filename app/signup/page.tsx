'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { AuthField, AuthShell, PasswordField } from '@/components/auth/auth-shell'
import { Button } from '@/components/ui/button'
import { InlineAlert, LoadingScreen } from '@/components/voicy/ui'
import { roleHome, useVoicy } from '@/lib/store'

type FieldErrors = {
  name?: string
  email?: string
  phone?: string
  password?: string
  confirm?: string
}

export default function SignupPage() {
  const { ready, user, signup, db } = useVoicy()
  const router = useRouter()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (ready && user && !busy) router.replace(roleHome(user.role))
  }, [ready, user, busy, router])

  if (!ready || (user && !busy)) {
    return <LoadingScreen label="Opening your account" />
  }

  const signupOpen = db.platformSettings.allowCustomerSignup

  if (!signupOpen) {
    return (
      <AuthShell>
        <div className="animate-fade rounded-2xl border border-border bg-card p-6">
          <h1 className="text-xl font-semibold tracking-[-0.02em]">Customer signup is paused</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            New customer accounts are temporarily closed by the platform team. If you already have an account, you can
            still sign in and use the demo.
          </p>
          <Button className="mt-5 h-10 w-full" render={<Link href="/login" />}>
            Go to sign in
          </Button>
        </div>
      </AuthShell>
    )
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const next: FieldErrors = {}
    if (name.trim().length < 2) next.name = 'Enter your full name.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.'
    if (phone.trim() && phone.replace(/[^0-9]/g, '').length < 7) next.phone = 'Enter a phone number we can reach you on.'
    if (password.length < 8) next.password = 'Use at least 8 characters.'
    if (confirm !== password) next.confirm = 'The passwords do not match yet.'
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setBusy(true)
    const result = signup({ name, email, password, phone })
    if (!result.ok) {
      setError(result.error)
      setBusy(false)
      return
    }
    toast.success(`Welcome to Voicy, ${result.user.name.split(' ')[0]}`)
    router.replace('/demo')
  }

  return (
    <AuthShell>
      <div className="animate-fade">
        {db.platformSettings.maintenanceNotice.trim() && (
          <InlineAlert tone="neutral" className="mb-5">
            {db.platformSettings.maintenanceNotice}
          </InlineAlert>
        )}
        <p className="text-xs font-medium tracking-[0.14em] text-terracotta uppercase">Customer accounts</p>
        <h1 className="mt-2 text-[1.9rem] leading-tight font-semibold tracking-[-0.035em]">Create customer account</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">
          Customer accounts are for trying Voicy&apos;s demo: choose a sample business, talk to it by simulated call or
          WhatsApp, and book an appointment. Customer accounts never see an admin dashboard.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-7 flex flex-col gap-4">
          <AuthField
            id="name"
            label="Full name"
            autoComplete="name"
            placeholder="Riley Morgan"
            value={name}
            onChange={(value) => {
              setName(value)
              setErrors((prev) => ({ ...prev, name: undefined }))
              setError(null)
            }}
            error={errors.name}
          />
          <AuthField
            id="email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(value) => {
              setEmail(value)
              setErrors((prev) => ({ ...prev, email: undefined }))
              setError(null)
            }}
            error={errors.email}
          />
          <AuthField
            id="phone"
            label="Phone number (optional)"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="(555) 019-0000"
            value={phone}
            onChange={(value) => {
              setPhone(value)
              setErrors((prev) => ({ ...prev, phone: undefined }))
              setError(null)
            }}
            error={errors.phone}
            hint="Only used to prefill the demo booking. We never place real calls."
          />
          <PasswordField
            id="password"
            label="Password"
            value={password}
            onChange={(value) => {
              setPassword(value)
              setErrors((prev) => ({ ...prev, password: undefined }))
              setError(null)
            }}
            autoComplete="new-password"
            error={errors.password}
            hint="At least 8 characters. Stored in this browser for the prototype only."
          />
          <PasswordField
            id="confirm"
            label="Confirm password"
            value={confirm}
            onChange={(value) => {
              setConfirm(value)
              setErrors((prev) => ({ ...prev, confirm: undefined }))
              setError(null)
            }}
            autoComplete="new-password"
            error={errors.confirm}
          />

          {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

          <Button type="submit" className="mt-1 h-10 w-full" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <UserPlus className="size-4" aria-hidden />}
            {busy ? 'Creating your account…' : 'Create customer account'}
          </Button>
        </form>

        <p className="mt-5 text-sm text-muted-foreground">
          Already have an account?{' '}
          <Link href="/login" className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">
            Sign in
          </Link>
        </p>
        <p className="mt-4 rounded-lg border border-line bg-card/70 px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
          Company admins and platform admins cannot sign up here. Platform admins create company admin accounts from the
          platform console.
        </p>
      </div>
    </AuthShell>
  )
}
