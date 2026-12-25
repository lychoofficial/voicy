'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ChevronRight, Info, MessageCircle, Pause, Pencil, PhoneCall, Play } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import {
  EmptyState,
  Field,
  InlineAlert,
  PageHeader,
  Pill,
  SectionCard,
  SimulatedPill,
} from '@/components/voicy/ui'
import { relativeTime } from '@/lib/date'
import { channelsOf, companyById } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { Channel } from '@/lib/types'
import { cn } from '@/lib/utils'

export default function ChannelsPage() {
  const { db, updateChannel } = useVoicy()
  const { scopedCompanyId } = usePlatformScope()
  const [editChannel, setEditChannel] = useState<Channel | null>(null)
  const [editValue, setEditValue] = useState('')
  const [editError, setEditError] = useState<string | null>(null)

  const scopedCompany = companyById(db, scopedCompanyId)
  const companies = scopedCompany ? [scopedCompany] : db.companies

  const toggle = (channel: Channel) => {
    const next = channel.status === 'active' ? 'paused' : 'active'
    const result = updateChannel(channel.id, { status: next })
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    const label = channel.type === 'voice' ? 'Voice' : 'WhatsApp'
    toast.success(
      next === 'active'
        ? `${label} is active again — the demo can use it`
        : `${label} paused — the demo will not offer it`,
    )
  }

  const openEdit = (channel: Channel) => {
    setEditChannel(channel)
    setEditValue(channel.identifier)
    setEditError(null)
  }

  const saveEdit = () => {
    if (!editChannel) return
    const value = editValue.trim()
    if (value.length < 5) {
      setEditError('Enter a valid phone number or WhatsApp ID.')
      return
    }
    const result = updateChannel(editChannel.id, { identifier: value })
    if (!result.ok) {
      setEditError(result.error)
      return
    }
    toast.success(`${editChannel.type === 'voice' ? 'Voice number' : 'WhatsApp ID'} updated`)
    setEditChannel(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={scopedCompany ? 'Company scope' : 'Platform-wide view'}
        title="Channels"
        description="The voice numbers and WhatsApp IDs Voicy answers on. Pausing a channel removes it from the customer demo immediately; transcripts already in the inbox stay put."
        actions={<SimulatedPill label="All connections simulated" />}
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-terracotta/20 bg-terracotta-soft/50 px-4 py-3 text-xs leading-relaxed text-foreground/80">
        <Info className="mt-0.5 size-4 shrink-0 text-terracotta" aria-hidden />
        <p>
          Every voice number and WhatsApp ID below is a simulated connection in this prototype. No calls are placed and
          no messages are sent outside the browser. In production these would be provisioned telephony and WhatsApp
          Business numbers, and the backend would verify each inbound webhook before Voicy answers.
        </p>
      </div>

      {companies.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={PhoneCall}
            title="No channels yet"
            description="Create a company first — each new company gets one voice and one WhatsApp channel, both simulated."
            action={<Button render={<Link href="/platform/companies" />}>Go to companies</Button>}
          />
        </SectionCard>
      ) : (
        <div className="flex flex-col gap-5">
          {companies.map((company) => {
            const channels = channelsOf(db, company.id)
            return (
              <SectionCard
                key={company.id}
                title={company.name}
                description={`${company.kind === 'clinic' ? 'Clinic' : 'Salon'}${company.address ? ` · ${company.address}` : ''}${company.active ? '' : ' · deactivated company'}`}
                actions={
                  <Button variant="ghost" size="sm" render={<Link href={`/platform/companies/${company.id}`} />}>
                    Company record
                    <ChevronRight aria-hidden />
                  </Button>
                }
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  {(['voice', 'whatsapp'] as const).map((type) => {
                    const channel = channels.find((item) => item.type === type)
                    const label = type === 'voice' ? 'Voice' : 'WhatsApp'
                    const Icon = type === 'voice' ? PhoneCall : MessageCircle
                    if (!channel) {
                      return (
                        <div
                          key={type}
                          className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-xs text-muted-foreground"
                        >
                          No {label} channel is configured for this company.
                        </div>
                      )
                    }
                    const active = channel.status === 'active'
                    return (
                      <article
                        key={channel.id}
                        className={cn(
                          'flex flex-col rounded-xl border p-4',
                          active ? 'border-border bg-card' : 'border-dashed border-border bg-muted/40',
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-primary">
                              <Icon className="size-4" aria-hidden />
                            </span>
                            <div>
                              <h3 className="text-sm font-semibold">{label}</h3>
                              <p className="text-xs text-muted-foreground">
                                {type === 'voice' ? 'Answers calls on the business number' : 'Replies to WhatsApp messages'}
                              </p>
                            </div>
                          </div>
                          {active ? <Pill tone="forest">Active</Pill> : <Pill tone="muted">Paused</Pill>}
                        </div>

                        <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs">
                          <dt className="text-muted-foreground">{type === 'voice' ? 'Number' : 'WhatsApp ID'}</dt>
                          <dd className="font-mono text-[11px] break-all">{channel.identifier}</dd>
                          <dt className="text-muted-foreground">Connection</dt>
                          <dd className="flex flex-wrap items-center gap-1.5">
                            <SimulatedPill />
                            <span className="text-muted-foreground">no live telephony</span>
                          </dd>
                          <dt className="text-muted-foreground">Updated</dt>
                          <dd className="text-muted-foreground">{relativeTime(channel.updatedAt)}</dd>
                        </dl>

                        {!active && (
                          <p className="mt-3 rounded-lg border border-line bg-background px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
                            Paused — the customer demo will say this channel is unavailable for {company.name}. Existing
                            conversations stay in the inbox.
                          </p>
                        )}
                        {!company.active && active && (
                          <p className="mt-3 rounded-lg border border-line bg-background px-2.5 py-2 text-[11px] leading-relaxed text-muted-foreground">
                            The company is deactivated, so this channel is not used until the company is reactivated.
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                          <Button variant={active ? 'outline' : 'default'} size="sm" onClick={() => toggle(channel)}>
                            {active ? <Pause aria-hidden /> : <Play aria-hidden />}
                            {active ? 'Pause channel' : 'Resume channel'}
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => openEdit(channel)}>
                            <Pencil aria-hidden />
                            Edit {type === 'voice' ? 'number' : 'ID'}
                          </Button>
                        </div>
                      </article>
                    )
                  })}
                </div>
              </SectionCard>
            )
          })}
        </div>
      )}

      <Dialog open={!!editChannel} onOpenChange={(open) => !open && setEditChannel(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Edit {editChannel?.type === 'voice' ? 'voice number' : 'WhatsApp ID'}
            </DialogTitle>
            <DialogDescription>
              The value customers would dial or message, and the value used in demo replies. Nothing is connected
              outside this browser.
            </DialogDescription>
          </DialogHeader>
          <Field
            label={editChannel?.type === 'voice' ? 'Voice number' : 'WhatsApp ID'}
            htmlFor="channel-identifier"
            error={editError ?? undefined}
          >
            <Input
              id="channel-identifier"
              value={editValue}
              onChange={(event) => {
                setEditValue(event.target.value)
                setEditError(null)
              }}
              className="h-9 bg-card"
              autoComplete="off"
            />
          </Field>
          {editError && <InlineAlert tone="terracotta">{editError}</InlineAlert>}
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setEditChannel(null)}>
              Cancel
            </Button>
            <Button onClick={saveEdit}>Save identifier</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
