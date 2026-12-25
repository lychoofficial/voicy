'use client'

import type { LucideIcon } from 'lucide-react'
import { AlertTriangle, Search, X } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { Activity, AppointmentStatus } from '@/lib/types'
import { STATUS_LABEL } from '@/lib/types'
import { VoicyMark } from './brand'
import { relativeTime } from '@/lib/date'

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
  className,
}: {
  title: string
  description?: ReactNode
  eyebrow?: ReactNode
  actions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="max-w-2xl">
        {eyebrow && <div className="mb-2 text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">{eyebrow}</div>}
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-balance sm:text-[1.75rem]">{title}</h1>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function SectionCard({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cn('rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(36,38,34,0.04)]', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="text-[0.95rem] font-semibold tracking-[-0.01em]">{title}</h2>}
            {description && <p className="mt-0.5 text-[0.8rem] leading-relaxed text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(bodyClassName ?? 'p-4 sm:p-5')}>{children}</div>
    </section>
  )
}

type PillTone = 'forest' | 'terracotta' | 'neutral' | 'muted' | 'outline'

const PILL_TONES: Record<PillTone, string> = {
  forest: 'bg-forest-soft text-primary',
  terracotta: 'bg-terracotta-soft text-terracotta',
  neutral: 'bg-secondary text-foreground',
  muted: 'bg-muted text-muted-foreground',
  outline: 'border border-border bg-transparent text-muted-foreground',
}

export function Pill({
  tone = 'neutral',
  children,
  className,
  icon: Icon,
}: {
  tone?: PillTone
  children: ReactNode
  className?: string
  icon?: LucideIcon
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] leading-5 font-medium whitespace-nowrap',
        PILL_TONES[tone],
        className,
      )}
    >
      {Icon && <Icon className="size-3" aria-hidden />}
      {children}
    </span>
  )
}

export function AppointmentStatusPill({ status, className }: { status: AppointmentStatus; className?: string }) {
  const tone: PillTone =
    status === 'confirmed' ? 'forest' : status === 'pending' ? 'terracotta' : status === 'completed' ? 'neutral' : 'muted'
  return (
    <Pill tone={tone} className={className}>
      {STATUS_LABEL[status]}
    </Pill>
  )
}

export function SimulatedPill({ label = 'Simulated', className }: { label?: string; className?: string }) {
  return (
    <Pill tone="terracotta" icon={AlertTriangle} className={className}>
      {label}
    </Pill>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}>
      <span className="flex size-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground">
        <Icon className="size-5" aria-hidden />
      </span>
      <h3 className="mt-3 text-sm font-semibold text-balance">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Search',
  label,
  className,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  label: string
  className?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 bg-card pl-8 pr-8"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-0.5 text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" aria-hidden />
        </button>
      )}
    </div>
  )
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string
  htmlFor?: string
  hint?: ReactNode
  error?: string
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-xs font-medium text-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs leading-relaxed text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

export function InlineAlert({
  tone = 'terracotta',
  children,
  className,
}: {
  tone?: 'terracotta' | 'forest' | 'neutral'
  children: ReactNode
  className?: string
}) {
  const tones = {
    terracotta: 'border-terracotta/25 bg-terracotta-soft text-terracotta',
    forest: 'border-primary/15 bg-forest-soft text-primary',
    neutral: 'border-border bg-muted text-muted-foreground',
  }
  return (
    <div role="status" className={cn('flex items-start gap-2 rounded-lg border px-3 py-2 text-xs leading-relaxed', tones[tone], className)}>
      <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Keep it',
  onConfirm,
  destructive = false,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel?: string
  onConfirm: () => void
  destructive?: boolean
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function LoadingScreen({ label = 'Opening your workspace' }: { label?: string }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 bg-background" role="status" aria-live="polite">
      <VoicyMark className="size-10 animate-pulse text-primary" tone="forest" />
      <p className="text-sm text-muted-foreground">{label}…</p>
    </div>
  )
}

export function AccessDenied({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="flex min-h-svh items-center justify-center bg-background px-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-[0_1px_2px_rgba(36,38,34,0.04)]">
        <VoicyMark className="mx-auto size-10 text-primary" />
        <h1 className="mt-4 text-xl font-semibold tracking-[-0.02em] text-balance">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
        {action && <div className="mt-5 flex justify-center">{action}</div>}
      </div>
    </div>
  )
}

export function ActivityFeed({
  items,
  showCompany = false,
  companyNames,
  emptyLabel = 'No recent activity yet.',
}: {
  items: Activity[]
  showCompany?: boolean
  companyNames?: Record<string, string>
  emptyLabel?: string
}) {
  if (items.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyLabel}</p>
  }
  return (
    <ul className="divide-y divide-line">
      {items.map((item) => (
        <li key={item.id} className="flex gap-3 py-2.5 first:pt-0 last:pb-0">
          <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-terracotta" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-[0.83rem] leading-relaxed text-foreground">{item.text}</p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
              {showCompany && item.companyId && companyNames?.[item.companyId] && (
                <>
                  <span>{companyNames[item.companyId]}</span>
                  <span aria-hidden>·</span>
                </>
              )}
              <time dateTime={item.at}>{relativeTime(item.at)}</time>
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}

export function LabeledValue({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">{label}</dt>
      <dd className="mt-1 text-sm text-foreground break-words">{children}</dd>
    </div>
  )
}

export function SubmitButton({
  pending,
  children,
  ...props
}: ComponentProps<typeof Button> & { pending?: boolean }) {
  return (
    <Button disabled={pending || props.disabled} {...props}>
      {children}
    </Button>
  )
}
