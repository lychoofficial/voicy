'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import {
  CalendarCheck,
  Check,
  ChevronLeft,
  Inbox,
  MessageSquareText,
  RotateCcw,
  Send,
  UserRoundCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { AppointmentDetail } from '@/components/voicy/appointment-detail'
import { initialsOf } from '@/components/voicy/app-shell'
import { ChannelIcon, MessageThread } from '@/components/voicy/conversation-ui'
import {
  AppointmentStatusPill,
  EmptyState,
  PageHeader,
  Pill,
  SearchField,
} from '@/components/voicy/ui'
import { formatDateMedium, formatTime, formatTimestamp, relativeDay, relativeTime } from '@/lib/date'
import {
  companyById,
  conversationsOf,
  lastMessagePreview,
  messagesOf,
} from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { Conversation } from '@/lib/types'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'unread' | 'handoff'

export default function InboxPage() {
  const {
    db,
    ready,
    user,
    sendStaffMessage,
    setConversationUnread,
    setConversationResolved,
    releaseHandoff,
  } = useVoicy()
  const companyId = user?.companyId ?? ''
  const company = companyById(db, companyId)

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [reply, setReply] = useState('')
  const [appointmentOpen, setAppointmentOpen] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const deepLinkHandled = useRef(false)

  const conversations = useMemo(
    () =>
      conversationsOf(db, companyId).sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt)),
    [db, companyId],
  )

  const unreadCount = conversations.filter((c) => c.unread && c.status !== 'resolved').length
  const handoffCount = conversations.filter((c) => c.handoff && c.status !== 'resolved').length

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return conversations.filter((conversation) => {
      if (filter === 'unread' && !conversation.unread) return false
      if (filter === 'handoff' && !conversation.handoff) return false
      if (!q) return true
      const haystack = [
        conversation.customerName,
        conversation.customerPhone,
        ...messagesOf(db, conversation.id).map((m) => m.text),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [conversations, filter, search, db])

  const selected = selectedId ? conversations.find((c) => c.id === selectedId) ?? null : null
  const messages = selected ? messagesOf(db, selected.id) : []
  const linkedAppointment =
    selected?.appointmentId ? db.appointments.find((a) => a.id === selected.appointmentId) ?? null : null

  useEffect(() => {
    if (!ready || deepLinkHandled.current || !db.conversations.length) return
    deepLinkHandled.current = true
    const param = new URLSearchParams(window.location.search).get('conversation')
    if (!param) return
    const target = db.conversations.find((c) => c.id === param && c.companyId === companyId)
    if (!target) return
    setSelectedId(target.id)
    if (target.unread) setConversationUnread(target.id, false)
  }, [ready, db.conversations, companyId, setConversationUnread])

  useEffect(() => {
    const node = scrollRef.current
    if (node) node.scrollTop = node.scrollHeight
  }, [selectedId, messages.length])

  if (!company) return null

  const openConversation = (conversation: Conversation) => {
    setSelectedId(conversation.id)
    setReply('')
    setAppointmentOpen(false)
    if (conversation.unread) setConversationUnread(conversation.id, false)
  }

  const submitReply = () => {
    if (!selected) return
    const text = reply.trim()
    if (!text) return
    const result = sendStaffMessage(selected.id, text)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setReply('')
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    submitReply()
  }

  const handleReplyKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== 'Enter' || event.shiftKey) return
    // Enter confirms CJK composition in some IMEs; never submit mid-composition.
    if (event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    submitReply()
  }

  const resolve = (conversation: Conversation) => {
    const result = setConversationResolved(conversation.id, true)
    if (result.ok) toast.success(`Conversation with ${conversation.customerName} resolved`)
    else toast.error(result.error)
  }

  const reopen = (conversation: Conversation) => {
    const result = setConversationResolved(conversation.id, false)
    if (result.ok) toast.success(`Conversation with ${conversation.customerName} reopened`)
    else toast.error(result.error)
  }

  const toggleRead = (conversation: Conversation) => {
    const result = setConversationUnread(conversation.id, !conversation.unread)
    if (!result.ok) toast.error(result.error)
  }

  const handBack = (conversation: Conversation) => {
    const result = releaseHandoff(conversation.id)
    if (result.ok) toast.success(`${conversation.customerName}’s thread is back with Voicy`)
    else toast.error(result.error)
  }

  const filters: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: conversations.length },
    { value: 'unread', label: 'Unread', count: unreadCount },
    { value: 'handoff', label: 'Handoffs', count: handoffCount },
  ]

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Inbox"
        description={`Calls and WhatsApp conversations Voicy handled for ${company.name}. Read transcripts, reply as staff, and return threads to Voicy when you are done.`}
      />

      <div className="flex h-[calc(100svh-13.5rem)] min-h-[540px] overflow-hidden rounded-xl border border-border bg-card shadow-[0_1px_2px_rgba(36,38,34,0.04)]">
        {/* Conversation list */}
        <aside
          aria-label="Conversations"
          className={cn(
            'w-full shrink-0 flex-col border-line lg:flex lg:w-[336px] lg:border-r',
            selected ? 'hidden' : 'flex',
          )}
        >
          <div className="border-b border-line p-3">
            <SearchField
              label="Search conversations"
              placeholder="Search customers or messages"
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
                  <span className={cn('tabular-nums', filter === option.value ? 'text-primary-foreground/75' : 'text-muted-foreground/80')}>
                    {option.count}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="scrollbar-thin flex-1 overflow-y-auto">
            {filtered.length === 0 ? (
              conversations.length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title="No conversations yet"
                  description="When Voicy answers a call or a WhatsApp message, the thread lands here with its transcript."
                  action={
                    <Button variant="outline" render={<Link href="/demo" />}>
                      Try the customer demo
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon={Inbox}
                  title="Nothing in this view"
                  description="No conversations match your search or filter right now."
                  action={
                    <Button
                      variant="outline"
                      onClick={() => {
                        setSearch('')
                        setFilter('all')
                      }}
                    >
                      Clear filters
                    </Button>
                  }
                />
              )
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
                          <span className="mt-0.5 line-clamp-1 block text-xs text-muted-foreground">
                            {lastMessagePreview(db, conversation)}
                          </span>
                          <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                              <ChannelIcon channel={conversation.channel} className="size-3" />
                              {conversation.channel === 'voice' ? 'Voice' : 'WhatsApp'}
                            </span>
                            {conversation.handoff && <Pill tone="terracotta">Handoff</Pill>}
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

        {/* Conversation detail */}
        <section
          aria-label="Conversation"
          className={cn('min-w-0 flex-1 flex-col', selected ? 'flex' : 'hidden lg:flex')}
        >
          {!selected ? (
            <div className="flex flex-1 items-center justify-center">
              <EmptyState
                icon={MessageSquareText}
                title="Select a conversation"
                description="Pick a call or WhatsApp thread on the left to read the transcript, see the linked booking, and reply."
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
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted-foreground">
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
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button variant="outline" size="sm" onClick={() => toggleRead(selected)}>
                    {selected.unread ? 'Mark read' : 'Mark unread'}
                  </Button>
                  {selected.handoff && (
                    <Button size="sm" onClick={() => handBack(selected)}>
                      <UserRoundCheck aria-hidden />
                      Return to Voicy
                    </Button>
                  )}
                  {selected.status === 'resolved' ? (
                    <Button variant="outline" size="sm" onClick={() => reopen(selected)}>
                      <RotateCcw aria-hidden />
                      Reopen
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" onClick={() => resolve(selected)}>
                      <Check aria-hidden />
                      Resolve
                    </Button>
                  )}
                </div>
              </header>

              {selected.handoff && (
                <p className="flex items-start gap-1.5 border-b border-terracotta/20 bg-terracotta-soft/60 px-4 py-2.5 text-xs leading-relaxed text-foreground/80">
                  <UserRoundCheck className="mt-0.5 size-3.5 shrink-0 text-terracotta" aria-hidden />
                  Voicy has paused for this thread. Reply as staff, then use “Return to Voicy” when the customer no
                  longer needs a person.
                </p>
              )}

              {linkedAppointment && (
                <div className="flex flex-wrap items-center gap-2 border-b border-line bg-background/60 px-4 py-2.5">
                  <CalendarCheck className="size-4 shrink-0 text-primary" aria-hidden />
                  <p className="min-w-0 flex-1 text-xs leading-relaxed">
                    <span className="font-medium">{linkedAppointment.serviceName}</span>
                    {" · "}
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
                <MessageThread messages={messages} customerName={selected.customerName} viewerLabel="You" />
              </div>

              <form onSubmit={handleSubmit} className="border-t border-line p-3">
                <label htmlFor="inbox-reply" className="sr-only">
                  Reply to {selected.customerName}
                </label>
                <div className="flex items-end gap-2">
                  <Textarea
                    id="inbox-reply"
                    value={reply}
                    onChange={(event) => setReply(event.target.value)}
                    onKeyDown={handleReplyKeyDown}
                    rows={2}
                    placeholder={`Reply to ${selected.customerName} as staff…`}
                    className="min-h-[44px] flex-1 resize-none bg-card"
                  />
                  <Button type="submit" disabled={!reply.trim()} aria-label="Send reply">
                    <Send aria-hidden />
                    <span className="hidden sm:inline">Send</span>
                  </Button>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  Replies are saved as staff messages. Enter sends, Shift + Enter adds a new line.
                </p>
              </form>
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
                    {linkedAppointment.serviceName} · {formatDateMedium(linkedAppointment.date)},{" "}
                    {formatTime(linkedAppointment.time)}
                  </span>
                </SheetDescription>
              </SheetHeader>
              <div className="scrollbar-thin flex-1 overflow-y-auto p-5">
                <AppointmentDetail appointment={linkedAppointment} db={db} />
              </div>
              <div className="border-t border-line p-4">
                <Button variant="outline" className="w-full" render={<Link href="/app/appointments" />}>
                  Open in appointments
                </Button>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
