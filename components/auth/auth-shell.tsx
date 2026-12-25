'use client'

import Link from 'next/link'
import { Eye, EyeOff } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { VoicyLogo, Waveform } from '@/components/voicy/brand'
import { cn } from '@/lib/utils'

const ROUTES = [
  { role: 'Platform admin', to: '/platform' },
  { role: 'Company admin', to: '/app' },
  { role: 'Customer', to: '/demo' },
]

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary px-10 py-10 text-primary-foreground lg:flex xl:px-14 xl:py-12">
        <VoicyLogo href="/" tone="ivory" />

        <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-28 size-[26rem] rounded-full border border-primary-foreground/10" />
        <div aria-hidden className="pointer-events-none absolute -right-10 -bottom-40 size-[26rem] rounded-full border border-primary-foreground/10" />

        <div className="relative">
          <Waveform bars={26} height={52} className="text-primary-foreground/80" />
          <p className="mt-8 max-w-md text-3xl leading-[1.1] font-medium tracking-[-0.035em] text-balance xl:text-[2.6rem]">
            Every call. Every chat. One receptionist.
          </p>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-primary-foreground/70">
            One sign-in for the whole platform. Voicy opens the workspace that belongs to your account.
          </p>
          <dl className="mt-10 max-w-sm">
            <p className="text-[10px] font-medium tracking-[0.16em] text-primary-foreground/50 uppercase">
              Where each account lands
            </p>
            {ROUTES.map((route) => (
              <div
                key={route.role}
                className="flex items-center justify-between gap-4 border-b border-primary-foreground/12 py-2.5 text-sm last:border-b-0"
              >
                <dt className="text-primary-foreground/80">{route.role}</dt>
                <dd className="font-mono text-xs text-primary-foreground/55">{route.to}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="relative max-w-sm text-xs leading-relaxed text-primary-foreground/50">
          Prototype authentication is demo-only. Accounts and passwords live in this browser; a production backend
          must verify every request.
        </p>
      </aside>

      <main className="flex min-h-svh flex-col">
        <div className="flex items-center justify-between px-5 py-4 sm:px-8 lg:hidden">
          <VoicyLogo href="/" />
          <Link href="/" className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Back to site
          </Link>
        </div>
        <div className="flex flex-1 items-start justify-center px-5 pt-4 pb-10 sm:px-8 sm:pt-10 lg:items-center lg:pt-10">
          <div className="w-full max-w-[26rem]">{children}</div>
        </div>
        <p className="px-5 pb-6 text-center text-xs text-muted-foreground sm:px-8 lg:hidden">
          Voicy
        </p>
      </main>
    </div>
  )
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete = 'current-password',
  placeholder = '••••••••',
  error,
  hint,
  inputClassName,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete?: string
  placeholder?: string
  error?: string
  hint?: string
  inputClassName?: string
}) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium">
        {label}
      </label>
      <div className="relative">
        <Input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
          className={cn('h-10 bg-card pr-10', inputClassName)}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
        >
          {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function AuthField({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder,
  autoComplete,
  error,
  hint,
  inputMode,
}: {
  id: string
  label: string
  type?: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  error?: string
  hint?: string
  inputMode?: 'text' | 'email' | 'tel'
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-xs font-medium">
        {label}
      </label>
      <Input
        id={id}
        name={id}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className="h-10 bg-card"
      />
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
