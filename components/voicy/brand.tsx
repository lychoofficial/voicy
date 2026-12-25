import Link from 'next/link'
import { cn } from '@/lib/utils'

type MarkTone = 'forest' | 'ivory' | 'bare'

export function VoicyMark({
  className,
  tone: _tone = 'forest',
  title,
}: {
  className?: string
  tone?: MarkTone
  title?: string
}) {
  return (
    <img
      src="/browser-tab.png"
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      className={cn('size-8 shrink-0 object-contain', className)}
    />
  )
}

export function VoicyLogo({
  href,
  className,
  tone = 'forest',
  wordClassName,
}: {
  href?: string
  className?: string
  tone?: MarkTone
  wordClassName?: string
}) {
  const content = (
    <span className={cn('inline-flex items-center gap-2', tone === 'ivory' ? 'text-background' : 'text-foreground', className)}>
      <VoicyMark tone={tone} className="size-7" />
      <span className={cn('text-[1.35rem] font-semibold tracking-[-0.055em]', wordClassName)}>
        Voicy
        <span aria-hidden className="mb-[1px] ml-0.5 inline-block size-[5px] rounded-full bg-terracotta" />
      </span>
    </span>
  )
  if (href) {
    return (
      <Link href={href} aria-label="Voicy home" className="inline-flex rounded-lg">
        {content}
      </Link>
    )
  }
  return content
}

const BAR_PATTERN = [0.38, 0.62, 0.9, 0.52, 1, 0.7, 0.44, 0.82, 0.58, 0.96, 0.4, 0.74, 0.5, 0.88, 0.64, 0.36]

export function Waveform({
  bars = 16,
  active = true,
  className,
  barClassName,
  height = 28,
}: {
  bars?: number
  active?: boolean
  className?: string
  barClassName?: string
  height?: number
}) {
  return (
    <span
      aria-hidden
      className={cn('inline-flex items-center justify-center gap-[3px]', className)}
      style={{ height }}
    >
      {Array.from({ length: bars }).map((_, i) => {
        const ratio = BAR_PATTERN[i % BAR_PATTERN.length]
        return (
          <span
            key={i}
            className={cn(
              'voicy-bar w-[3px] rounded-full bg-current',
              !active && '!animate-none opacity-60',
              barClassName,
            )}
            style={{
              height: `${Math.round(height * ratio)}px`,
              animationDelay: `${(i % 7) * 0.09}s`,
              animationDuration: `${0.9 + (i % 5) * 0.12}s`,
            }}
          />
        )
      })}
    </span>
  )
}

export function LiveDot({ className, label }: { className?: string; label?: string }) {
  return (
    <span className={cn('relative inline-flex size-2', className)} aria-hidden={label ? undefined : true}>
      {label && <span className="sr-only">{label}</span>}
      <span className="absolute inline-flex size-2 rounded-full bg-current opacity-60 animate-ping-soft" />
      <span className="relative inline-flex size-2 rounded-full bg-current" />
    </span>
  )
}
