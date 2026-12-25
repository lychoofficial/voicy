'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarCheck,
  ChevronLeft,
  Inbox,
  Lock,
  MessageSquareText,
  UserRoundCheck,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { AppointmentDetail } from '@/components/voicy/appointment-detail'
import { initialsOf } from '@/components/voicy/app-shell'
import { ChannelIcon, MessageThread } from '@/components/voicy/conversation-ui'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import {
  AppointmentStatusPill,
  EmptyState,
  PageHeader,
  Pill,
  SearchField,
} from '@/components/voicy/ui'
import { formatTime, formatTimestamp, relativeDay, relativeTime } from '@/lib/date'
import { companyName, lastMessagePreview, messagesOf } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { Conversation } from '@/lib/types'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'unread' | 'handoff'

export default function PlatformInboxPage() {
  const { db, ready } = useVoicy()
  const { scopeId, setScopeId, scopedCompanyId } = usePlatformScope()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [appointmentOpen, setAppointmentOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const deepLinkHandled = useRef(false)

  const companyItems = useMemo(
    () => [
      { value: 'all', label: 'All companies' },
      ...db.companies.map((company) => ({
        value: company.id,
        label: company.active ? company.name : `${company.name} (deactivated)`,
      })),
    ],
    [db.companies],
  )

  useEffect(() => {
    if (!ready || deepLinkHandled.current) return
    deepLinkHandled.current = true
    const param = new URLSearchParams(window.location.search).get('conversation')
    if (param && db.conversations.some((conversation) => conversation.id === param)) setSelectedId(param)
  }, [ready, db.conversations])

  const scopedConversations = useMemo(() => {
    const source = scopedCompanyId
      ? db.conversations.filter((conversation) => conversation.companyId === scopedCompanyId)
      : db.conversations
    return [...source].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
  }, [db.conversations, scopedCompanyId])

  const unreadCount = scopedConversations.filter((c) => c.unread && c.status !== 'resolved').length
  const handoffCount = scopedConversations.filter((c) => c.handoff && c.status !== 'resolved').length

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return scopedConversations.filter((conversation) => {
      if (filter === 'unread' && !(conversation.unread && conversation.status !== 'resolved')) return false
      if (filter === 'handoff' && !(conversation.handoff && conversation.status !== 'resolved')) return false
      if (!q) return true
      return [
        conversation.customerName,
        conversation.customerPhone,
        companyName(db, conversation.companyId),
        ...messagesOf(db, conversation.id).map((message) => message.text),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [scopedConversations, filter, search, db])

  const selected = selectedId ? db.conversations.find((conversation) => conversation.id === selectedId) ?? null : null
  const messages = selected ? messagesOf(db, selected.id) : []
  const linkedAppointment =
    selected?.appointmentId ? db.appointments.find((appointment) => appointment.id === selected.appointmentId) ?? null : null

  useEffect(() => {
    const node = scrollRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [selectedId, messages.length])

  const openConversation = (conversation: Conversation) => {
    setSelectedId(conversation.id)
    setAppointmentOpen(false)
  }

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: scopedConversations.length },
    { value: 'unread', label: 'Unread', count: unreadCount },
    { value: 'handoff', label: 'Handoffs', count: handoffCount },
  ]

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        eyebrow={scopedCompanyId ? 'Company scope' : 'Platform-wide view'}
        title="Inbox"
        description="Conversations Voicy handled across companies. This view is read-only: company admins reply and resolve threads from their own workspace."
      />

      <div className="flex flex-wrap items-center gap-2">
        <Select
          items={companyItems}
          value={scopeId === 'all' ? 'all' : scopeId}
          onValueChange={(value) => setScopeId((value as string) ?? 'all')}
        >
          <SelectTrigger className="w-[12rem] bg-card" aria-label="Filter by company">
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
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {scopedConversations.length} conversation{scopedConversations.length === 1 ? '' : 's'} · {unreadCount} unread
          · {handoffCount} handoff{handoffCount === 1 ? '' : 's'}
        </p>
      </div>

      <div className="flex h-[calc(100svh-15.5rem)] min-h-[540px] overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(36,38,34,0.04)]">
        <aside
          aria-label="Conversations"
          className={cn(
            'w-full shrink-0 flex-col border-line lg:flex lg:w-[360px] lg:border-r',
            selected ? 'hidden' : 'flex',
          )}
        >
          <div className="border-b border-line p-3">
            <SearchField
              label="Search conversations"
              placeholder="Search customer, company or message"
              value={search}
              onChange={setSearch}
            />
            <div className="mt-2.5 flex items-center gap-1" role="group" aria-label="Filter conversations">
              {filters.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={filter === option.value}
                  onClick={() => setFilter(option.value)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                    filter === option.value
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  {option.label}
                  <span
                    className={cn(
                      'tabular-nums',
                      filter === option.value ? 'text-primary-foreground/75' : 'text-muted-foreground/80',
                    )}
                  >
                    {option.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="scrollbar-thin flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title={scopedConversations.length === 0 ? 'No conversations in this view' : 'Nothing matches these filters'}
                description={
                  scopedConversations.length === 0
                    ? 'When Voicy answers a call or WhatsApp message for a company in scope, the thread appears here.'
                    : 'Try a different search, filter or company scope.'
                }
                action={
                  scopedConversations.length > 0 ? (
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearch('')
                        setFilter('all')
                      }}
                    >
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul>
                {filtered.map((conversation) => {
                  const isActive = conversation.id === selected?.id
                  return (
                    <li key={conversation.id} className="border-b border-line last:border-b-0">
                      <button
                        type="button"
                        onClick={() => openConversation(conversation)}
                        aria-current={isActive ? 'true' : undefined}
                        className={cn(
                          'flex w-full gap-3 px-3 py-3 text-left transition-colors',
                          isActive ? 'bg-forest-soft/70' : 'hover:bg-muted/70',
                        )}
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-forest-soft text-[11px] font-semibold text-primary">
                          {initialsOf(conversation.customerName)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate text-sm font-medium">{conversation.customerName}</span>
                              {conversation.unread && (
                                <span className="size-1.5 shrink-0 rounded-full bg-terracotta">
                                  <span className="sr-only">Unread</span>
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 text-[11px] text-muted-foreground">
                              {relativeTime(conversation.lastMessageAt)}
                            </span>
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {companyName(db, conversation.companyId)}
                          </span>
                          <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                            {lastMessagePreview(db, conversation)}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                              <ChannelIcon channel={conversation.channel} className="size-3" />
                              {conversation.channel === 'voice' ? 'Voice' : 'WhatsApp'}
                            </span>
                            {conversation.handoff && conversation.status !== 'resolved' && (
                              <Pill tone="terracotta">Handoff</Pill>
                            )}
                            {conversation.appointmentId && <Pill tone="forest">Booked</Pill>}
                            {conversation.status === 'resolved' && <Pill tone="muted">Resolved</Pill>}
                          </span>
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>

        <section aria-label="Conversation" className={cn('min-w-0 flex-1 flex-col', selected ? 'flex' : 'hidden lg:flex')}>
          {!selected ? (
            <div className="flex flex-1 items-center justify-center">
              <EmptyState
                icon={MessageSquareText}
                title="Select a conversation"
                description="Choose a thread to read the full transcript, see the linked appointment and check handoff status."
              />
            </div>
          ) : (
            <>
              <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4">
                <div className="flex min-w-0 items-start gap-2.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="-ml-1.5 shrink-0 lg:hidden"
                    onClick={() => setSelectedId(null)}
                    aria-label="Back to conversations"
                  >
                    <ChevronLeft aria-hidden />
                  </Button>
                  <span className="hidden size-9 shrink-0 items-center justify-center rounded-full bg-forest-soft text-[11px] font-semibold text-primary sm:flex">
                    {initialsOf(selected.customerName)}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="truncate text-[0.95rem] font-semibold">{selected.customerName}</h2>
                      {selected.status === 'handed_off' && <Pill tone="terracotta">Handed off</Pill>}
                      {selected.status === 'resolved' && <Pill tone="muted">Resolved</Pill>}
                      {selected.status === 'open' && <Pill tone="forest">Voicy handling</Pill>}
                      {selected.simulated && <Pill tone="outline">Simulated</Pill>}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
                      <Link
                        href={`/platform/companies/${selected.companyId}`}
                        className="underline-offset-4 hover:text-foreground hover:underline"
                      >
                        {companyName(db, selected.companyId)}
                      </Link>
                      <span aria-hidden>·</span>
                      <span className="inline-flex items-center gap-1">
                        <ChannelIcon channel={selected.channel} className="size-3" />
                        {selected.channel === 'voice' ? 'Voice call' : 'WhatsApp'}
                      </span>
                      <span aria-hidden>·</span>
                      <span>{selected.customerPhone}</span>
                      <span aria-hidden>·</span>
                      <span>Started {formatTimestamp(selected.startedAt)}</span>
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" render={<Link href={`/platform/companies/${selected.companyId}`} />}>
                  Company record
                </Button>
              </header>

              {selected.handoff && selected.status !== 'resolved' && (
                <p className="flex items-start gap-1.5 border-b border-terracotta/20 bg-terracotta-soft/60 px-4 py-2.5 text-xs leading-relaxed text-foreground/80">
                  <UserRoundCheck className="mt-0.5 size-3.5 shrink-0 text-terracotta" aria-hidden />
                  Handed off to the company’s team. Voicy is paused for this thread until an admin replies and returns
                  it to Voicy.
                </p>
              )}

              {linkedAppointment && (
                <div className="flex flex-wrap items-center gap-2 border-b border-line bg-background/60 px-4 py-2.5">
                  <CalendarCheck className="size-4 shrink-0 text-primary" aria-hidden />
                  <p className="min-w-0 flex-1 text-xs leading-relaxed">
                    <span className="font-medium">{linkedAppointment.serviceName}</span>
                    {' · '}
                    {relativeDay(linkedAppointment.date)}, {formatTime(linkedAppointment.time)}
                    <span className="text-muted-foreground"> · {linkedAppointment.reference}</span>
                  </p>
                  <AppointmentStatusPill status={linkedAppointment.status} />
                  <Button variant="ghost" size="xs" onClick={() => setAppointmentOpen(true)}>
                    Details
                  </Button>
                </div>
              )}

              <div ref={scrollRef} className="scrollbar-thin flex-1 overflow-y-auto bg-background/40 p-4">
                <MessageThread messages={messages} customerName={selected.customerName} viewerLabel="Staff" />
              </div>

              <div className="flex items-start gap-2 border-t border-line bg-background/60 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                <p>
                  Read-only platform view. Company admins reply, resolve and return conversations from their inbox.
                  Platform admins do not send messages to customers.
                </p>
              </div>
            </>
          )}
        </section>
      </div>

      <Sheet open={appointmentOpen} onOpenChange={setAppointmentOpen}>
        <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
          {linkedAppointment && (
            <>
              <SheetHeader className="border-b border-line p-5 pr-12">
                <SheetTitle className="text-lg tracking-[-0.02em]">{linkedAppointment.customerName}</SheetTitle>
                <SheetDescription className="flex flex-wrap items-center gap-2">
                  <AppointmentStatusPill status={linkedAppointment.status} />
                  <span>
                    {linkedAppointment.serviceName} · {relativeDay(linkedAppointment.date)},{' '}
                    {formatTime(linkedAppointment.time)}
                  </span>
                </SheetDescription>
              </SheetHeader>
              <div className="scrollbar-thin flex-1 overflow-y-auto p-5">
                <AppointmentDetail appointment={linkedAppointment} db={db} showCompany />
              </div>
              <div className="border-t border-line p-4">
                <Button variant="outline" className="w-full" render={<Link href={`/platform/companies/${linkedAppointment.companyId}`} />}>
                  Open company record
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
