'use client'

import { Info, MessageCircle, Phone } from 'lucide-react'
import { formatClock, formatTimestamp } from '@/lib/date'
import type { Message, MessageRole } from '@/lib/types'
import { cn } from '@/lib/utils'
import { VoicyMark } from './brand'

export const CHANNEL_LABEL: Record<'voice' | 'whatsapp', string> = {
  voice: 'Voice call',
  whatsapp: 'WhatsApp',
}

export function ChannelIcon({ channel, className }: { channel: 'voice' | 'whatsapp'; className?: string }) {
  const Icon = channel === 'voice' ? Phone : MessageCircle
  return <Icon className={className} aria-hidden />
}

function BubbleLabel({ role, customerName, viewerLabel }: { role: MessageRole; customerName: string; viewerLabel: string }) {
  if (role === 'customer') return <>{customerName || 'Customer'}</>
  if (role === 'voicy') return <>Voicy</>
  return <>{viewerLabel}</>
}

export function MessageThread({
  messages,
  customerName,
  viewerLabel = 'Staff',
  tone = 'light',
  className,
}: {
  messages: Message[]
  customerName: string
  viewerLabel?: string
  tone?: 'light' | 'dark'
  className?: string
}) {
  const dark = tone === 'dark'

  if (messages.length === 0) {
    return <p className={cn('py-8 text-center text-sm text-muted-foreground', className)}>No messages in this conversation yet.</p>
  }

  return (
    <ol className={cn('flex flex-col gap-3', className)}>
      {messages.map((message) => {
        if (message.role === 'system') {
          return (
            <li key={message.id} className="flex justify-center">
              <p
                className={cn(
                  'flex max-w-[92%] items-start gap-1.5 rounded-full px-3 py-1 text-center text-[11px] leading-relaxed',
                  dark ? 'bg-primary-foreground/10 text-primary-foreground/65' : 'bg-muted text-muted-foreground',
                )}
              >
                <Info className="mt-0.5 size-3 shrink-0" aria-hidden />
                <span>{message.text}</span>
              </p>
            </li>
          )
        }

        const isStaff = message.role === 'staff'
        const isVoicy = message.role === 'voicy'

        return (
          <li key={message.id} className={cn('flex items-end gap-2', isStaff && 'justify-end')}>
            {isVoicy && !dark && <VoicyMark className="mb-4 size-6 shrink-0 text-primary" />}
            <div className={cn('flex max-w-[84%] flex-col gap-1', isStaff && 'items-end')}>
              <p
                className={cn(
                  'flex items-center gap-1.5 text-[10px] font-medium tracking-[0.06em] uppercase',
                  dark ? 'text-primary-foreground/55' : 'text-muted-foreground',
                  isStaff && 'justify-end',
                )}
              >
                <BubbleLabel role={message.role} customerName={customerName} viewerLabel={viewerLabel} />
                <span className="font-normal tracking-normal normal-case opacity-80" title={formatTimestamp(message.at)}>
                  {formatClock(message.at)}
                </span>
              </p>
              <div
                className={cn(
                  'rounded-2xl px-3.5 py-2 text-[0.83rem] leading-relaxed break-words',
                  dark
                    ? isVoicy
                      ? 'rounded-bl-md bg-primary-foreground text-primary'
                      : isStaff
                        ? 'rounded-br-md bg-primary-foreground/25 text-primary-foreground'
                        : 'rounded-bl-md bg-primary-foreground/10 text-primary-foreground'
                    : isStaff
                      ? 'rounded-br-md bg-primary text-primary-foreground'
                      : isVoicy
                        ? 'rounded-bl-md border border-border bg-card text-foreground'
                        : 'rounded-bl-md bg-secondary text-foreground',
                )}
              >
                {message.text}
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}
