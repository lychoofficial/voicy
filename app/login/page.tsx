'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type FormEvent } from 'react'
import { Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { AuthField, AuthShell, PasswordField } from '@/components/auth/auth-shell'
import { DemoAccounts } from '@/components/auth/demo-accounts'
import { Button } from '@/components/ui/button'
import { InlineAlert, LoadingScreen } from '@/components/voicy/ui'
import { roleHome, useVoicy } from '@/lib/store'

export default function LoginPage() {
  const { ready, user, login, db } = useVoicy()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (ready && user && !busy) router.replace(roleHome(user.role))
  }, [ready, user, busy, router])

  if (!ready || (user && !busy)) {
    return <LoadingScreen label="Opening your workspace" />
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    const nextErrors: { email?: string; password?: string } = {}
    if (!email.trim()) nextErrors.email = 'Enter your email address.'
    if (!password) nextErrors.password = 'Enter your password.'
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setBusy(true)
    const result = login(email, password)
    if (!result.ok) {
      setError(result.error)
      setBusy(false)
      return
    }
    toast.success(`Welcome back, ${result.user.name.split(' ')[0]}`)
    router.replace(roleHome(result.user.role))
  }

  return (
    <AuthShell>
      <div className="animate-fade">
        {db.platformSettings.maintenanceNotice.trim() && (
          <InlineAlert tone="neutral" className="mb-5">
            {db.platformSettings.maintenanceNotice}
          </InlineAlert>
        )}
        <p className="text-xs font-medium tracking-[0.14em] text-terracotta uppercase">Welcome back</p>
        <h1 className="mt-2 text-[1.9rem] leading-tight font-semibold tracking-[-0.035em]">Sign in to Voicy</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">
          Use the email and password for your account. Voicy opens the workspace that matches your role — there is no
          role picker.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-7 flex flex-col gap-4">
          <AuthField
            id="email"
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@business.example"
            value={email}
            onChange={(value) => {
              setEmail(value)
              setFieldErrors((prev) => ({ ...prev, email: undefined }))
              setError(null)
            }}
            error={fieldErrors.email}
          />
          <PasswordField
            id="password"
            label="Password"
            value={password}
            onChange={(value) => {
              setPassword(value)
              setFieldErrors((prev) => ({ ...prev, password: undefined }))
              setError(null)
            }}
            autoComplete="current-password"
            error={fieldErrors.password}
          />

          {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

          <Button type="submit" className="mt-1 h-10 w-full" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LogIn className="size-4" aria-hidden />}
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-5 text-sm text-muted-foreground">
          New here?{' '}
          <Link href="/signup" className="font-medium text-primary underline underline-offset-4 hover:text-primary/80">
            Create customer account
          </Link>
        </p>

        <DemoAccounts
          onPick={(accountEmail, accountPassword) => {
            setEmail(accountEmail)
            setPassword(accountPassword)
            setFieldErrors({})
            setError(null)
          }}
        />

        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/" className="underline-offset-4 hover:text-foreground hover:underline">
            Back to the website
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
