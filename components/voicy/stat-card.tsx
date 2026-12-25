import Link from 'next/link'
import { ArrowRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  href,
  linkLabel,
  className,
}: {
  icon: LucideIcon
  label: string
  value: ReactNode
  sub?: string
  href?: string
  linkLabel?: string
  className?: string
}) {
  return (
    <section
      className={cn(
        'flex flex-col rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(36,38,34,0.04)]',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="mt-1.5 text-[1.85rem] leading-none font-semibold tracking-[-0.04em] tabular-nums">{value}</p>
        </div>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-primary">
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      {sub && <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{sub}</p>}
      {href && linkLabel && (
        <Link
          href={href}
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary underline-offset-4 hover:underline"
        >
          {linkLabel}
          <ArrowRight className="size-3" aria-hidden />
        </Link>
      )}
    </section>
  )
}
