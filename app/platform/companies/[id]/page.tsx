'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import {
  ArrowLeft,
  BookOpenText,
  CalendarDays,
  Check,
  ChevronRight,
  MessageSquareText,
  Pencil,
  Plus,
  Power,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { CompanyDialog } from '@/components/platform/company-dialog'
import { Button } from '@/components/ui/button'
import { initialsOf } from '@/components/voicy/app-shell'
import { ChannelIcon } from '@/components/voicy/conversation-ui'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import { StatCard } from '@/components/voicy/stat-card'
import {
  ActivityFeed,
  AppointmentStatusPill,
  ConfirmDialog,
  EmptyState,
  LabeledValue,
  PageHeader,
  Pill,
  SectionCard,
} from '@/components/voicy/ui'
import { dateKey, formatDateMedium, formatTime, relativeDay, relativeTime, todayKey } from '@/lib/date'
import {
  activityOf,
  adminsOf,
  agentOf,
  appointmentsOf,
  channelFor,
  channelsOf,
  companyById,
  companyStats,
  knowledgeOf,
  scheduleSort,
} from '@/lib/queries'
import { useVoicy } from '@/lib/store'

export default function CompanyRecordPage() {
  const params = useParams<{ id: string }>()
  const id = typeof params?.id === 'string' ? params.id : ''
  const { db, setCompanyActive } = useVoicy()
  const { setScopeId } = usePlatformScope()
  const router = useRouter()
  const [editOpen, setEditOpen] = useState(false)
  const [toggleOpen, setToggleOpen] = useState(false)

  const company = companyById(db, id)
  const agent = company ? agentOf(db, company.id) : undefined
  const knowledge = company ? knowledgeOf(db, company.id) : undefined
  const channels = company ? channelsOf(db, company.id) : []
  const admins = company ? adminsOf(db, company.id) : []
  const stats = company ? companyStats(db, company.id) : null
  const recent = company ? activityOf(db, company.id, 6) : []

  const upcoming = useMemo(() => {
    if (!company) return []
    const today = todayKey()
    return appointmentsOf(db, company.id)
      .filter(
        (appointment) =>
          appointment.date >= today && (appointment.status === 'confirmed' || appointment.status === 'pending'),
      )
      .sort(scheduleSort)
      .slice(0, 4)
  }, [db, company])

  if (!company || !stats) {
    return (
      <SectionCard>
        <EmptyState
          icon={CalendarDays}
          title="Company not found"
          description="This company may have been removed, or the link is out of date."
          action={
            <Button render={<Link href="/platform/companies" />}>
              <ArrowLeft aria-hidden />
              All companies
            </Button>
          }
        />
      </SectionCard>
    )
  }

  const goScoped = (path: string) => {
    setScopeId(company.id)
    router.push(path)
  }

  const toggleActive = () => {
    const next = !company.active
    const result = setCompanyActive(company.id, next)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(next ? `${company.name} is active again` : `${company.name} was deactivated`)
    setToggleOpen(false)
  }

  const voice = channelFor(db, company.id, 'voice')
  const whatsapp = channelFor(db, company.id, 'whatsapp')

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/platform/companies"
        className="inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        All companies
      </Link>

      <PageHeader
        eyebrow={`${company.kind === 'clinic' ? 'Clinic' : 'Salon'} · Added ${formatDateMedium(dateKey(new Date(company.createdAt)))}`}
        title={company.name}
        description={
          <>
            {company.tagline || 'No short description yet.'}
            <span className="mt-1 block text-xs">
              {[company.address, company.email, company.phone].filter(Boolean).join(' · ')}
            </span>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="lg" onClick={() => setEditOpen(true)}>
              <Pencil aria-hidden />
              Edit details
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={() => setToggleOpen(true)}
              className={company.active ? 'text-destructive hover:text-destructive' : undefined}
            >
              <Power aria-hidden />
              {company.active ? 'Deactivate' : 'Reactivate'}
            </Button>
            <Button size="lg" onClick={() => goScoped('/platform')}>
              Work in this scope
              <ChevronRight aria-hidden />
            </Button>
          </>
        }
      />

      <div className="flex items-center gap-2">
        {company.active ? <Pill tone="forest">Active workspace</Pill> : <Pill tone="muted">Deactivated</Pill>}
        {agent && agent.status === 'draft' && <Pill tone="terracotta">Agent has unpublished changes</Pill>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Check}
          label="Active admins"
          value={stats.admins}
          sub={`${admins.length} admin account${admins.length === 1 ? '' : 's'} in total`}
        />
        <StatCard
          icon={Sparkles}
          label="AI agent"
          value={!agent || agent.publishedVersion === null ? 'Draft' : `v${agent.publishedVersion}`}
          sub={agent ? `${agent.config.name} · ${agent.config.services.length} services` : 'No agent yet'}
          linkLabel="Configure agent"
          href={agent ? `/platform/agents/${agent.id}` : '/platform/agents'}
        />
        <StatCard
          icon={MessageSquareText}
          label="Channels"
          value={`${stats.activeChannels}/${stats.channels}`}
          sub="Active channels. All connections are simulated."
        />
        <StatCard
          icon={CalendarDays}
          label="Upcoming appointments"
          value={stats.upcoming}
          sub={`${stats.appointments} booking${stats.appointments === 1 ? '' : 's'} on record`}
          linkLabel="Open appointments"
          href="/platform/appointments"
        />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start">
        <div className="flex flex-col gap-5">
          <SectionCard
            title="Company admins"
            description="Admins created by the platform team and assigned to this company."
            actions={
              <Button variant="ghost" size="sm" onClick={() => goScoped('/platform/users')}>
                Manage users
                <ChevronRight aria-hidden />
              </Button>
            }
            bodyClassName="p-4 sm:p-5"
          >
            {admins.length === 0 ? (
              <EmptyState
                icon={Plus}
                title="No admins assigned"
                description="Create an admin account in Users and assign this company so someone can run the workspace."
                action={
                  <Button variant="outline" onClick={() => goScoped('/platform/users')}>
                    <Plus aria-hidden />
                    Create admin
                  </Button>
                }
                className="py-6"
              />
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {admins.map((admin) => (
                  <li key={admin.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-forest-soft text-[10px] font-semibold text-primary">
                      {initialsOf(admin.name)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{admin.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{admin.email}</p>
                    </div>
                    <div className="hidden text-right text-xs text-muted-foreground sm:block">
                      {admin.lastLoginAt ? relativeTime(admin.lastLoginAt) : 'Never signed in'}
                    </div>
                    {admin.active ? <Pill tone="forest">Active</Pill> : <Pill tone="muted">Deactivated</Pill>}
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="AI agent & knowledge"
            description="How Voicy answers for this company. Draft changes stay private until published."
            actions={
              agent ? (
                <Button variant="ghost" size="sm" render={<Link href={`/platform/agents/${agent.id}`} />}>
                  Configure agent
                  <ChevronRight aria-hidden />
                </Button>
              ) : undefined
            }
          >
            {agent ? (
              <div className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">{agent.config.name}</p>
                  {agent.status === 'published' && agent.publishedVersion !== null ? (
                    <Pill tone="forest">Published v{agent.publishedVersion}</Pill>
                  ) : agent.publishedVersion === null ? (
                    <Pill tone="terracotta">Draft · not published</Pill>
                  ) : (
                    <Pill tone="terracotta">Draft changes · live v{agent.publishedVersion}</Pill>
                  )}
                </div>
                <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  <LabeledValue label="Booking rules">
                    {agent.config.bookingDurationMin} min bookings · {agent.config.capacityPerSlot} per slot
                  </LabeledValue>
                  <LabeledValue label="Languages">{agent.config.languages.join(', ')}</LabeledValue>
                  <LabeledValue label="Handoff">
                    {agent.config.handoff.enabled
                      ? `On — ${agent.config.handoff.transferTo || 'team line'}`
                      : 'Off — urgent notes go to the inbox'}
                  </LabeledValue>
                  <LabeledValue label="Last updated">{relativeTime(agent.updatedAt)}</LabeledValue>
                </dl>
                <div>
                  <p className="text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">Services</p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {agent.config.services.map((service) => (
                      <Pill key={service} tone="outline">
                        {service}
                      </Pill>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-background px-3 py-2.5">
                  <div className="flex items-center gap-2.5">
                    <BookOpenText className="size-4 shrink-0 text-primary" aria-hidden />
                    <div>
                      <p className="text-sm font-medium">Knowledge & prompts</p>
                      <p className="text-xs text-muted-foreground">
                        {knowledge ? `${knowledge.faqs.length} FAQ${knowledge.faqs.length === 1 ? '' : 's'} · updated ${relativeTime(knowledge.updatedAt)}` : 'Not set up yet'}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => goScoped('/platform/knowledge')}>
                    Edit knowledge
                  </Button>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={Sparkles}
                title="No agent configured"
                description="Create an agent for this company to answer calls and WhatsApp messages."
                action={
                  <Button variant="outline" onClick={() => goScoped('/platform/agents')}>
                    Go to AI agents
                  </Button>
                }
                className="py-6"
              />
            )}
          </SectionCard>

          <SectionCard
            title="Upcoming appointments"
            description="Next confirmed and pending bookings."
            actions={
              <Button variant="ghost" size="sm" onClick={() => goScoped('/platform/appointments')}>
                All appointments
                <ChevronRight aria-hidden />
              </Button>
            }
            bodyClassName="p-2 sm:p-3"
          >
            {upcoming.length === 0 ? (
              <EmptyState
                icon={CalendarDays}
                title="No upcoming appointments"
                description="Bookings from Voicy, the demo or staff will appear here."
                className="py-8"
              />
            ) : (
              <ul className="flex flex-col divide-y divide-line">
                {upcoming.map((appointment) => (
                  <li key={appointment.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setScopeId(company.id)
                        router.push(`/platform/appointments?appointment=${appointment.id}`)
                      }}
                      className="grid w-full grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-muted sm:grid-cols-[7.5rem_minmax(0,1.2fr)_minmax(0,1fr)_auto_1rem]"
                    >
                      <span className="font-mono text-[11px] leading-tight text-muted-foreground">
                        {formatTime(appointment.time)}
                        <span className="mt-0.5 block">{relativeDay(appointment.date)}</span>
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium">{appointment.customerName}</span>
                        <span className="block truncate text-xs text-muted-foreground">{appointment.serviceName}</span>
                      </span>
                      <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex">
                        {(appointment.channel === 'voice' || appointment.channel === 'whatsapp') && (
                          <ChannelIcon channel={appointment.channel} className="size-3.5" />
                        )}
                        {appointment.source === 'demo'
                          ? 'Customer demo'
                          : appointment.source === 'staff'
                            ? 'Added by staff'
                            : 'Existing booking'}
                      </span>
                      <AppointmentStatusPill status={appointment.status} />
                      <ChevronRight className="hidden size-4 text-muted-foreground/60 sm:block" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>

        <div className="flex flex-col gap-5">
          <SectionCard
            title="Channels"
            description="Where Voicy answers for this company."
            actions={
              <Button variant="ghost" size="sm" onClick={() => goScoped('/platform/channels')}>
                Manage
                <ChevronRight aria-hidden />
              </Button>
            }
          >
            <ul className="flex flex-col gap-3">
              {[
                { type: 'voice' as const, channel: voice },
                { type: 'whatsapp' as const, channel: whatsapp },
              ].map(({ type, channel }) => (
                <li key={type} className="flex items-center gap-3 rounded-lg border border-line bg-background px-3 py-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-primary">
                    <ChannelIcon channel={type} className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{type === 'voice' ? 'Voice' : 'WhatsApp'}</p>
                    <p className="truncate text-xs text-muted-foreground">{channel?.identifier ?? 'Not configured'}</p>
                  </div>
                  {channel?.status === 'active' ? <Pill tone="forest">Active</Pill> : <Pill tone="muted">Paused</Pill>}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              All connections are simulated in this prototype. Pausing a channel removes it from the customer demo.
            </p>
          </SectionCard>

          <SectionCard title="Recent activity" bodyClassName="px-4 py-4 sm:px-5 sm:py-4">
            <ActivityFeed items={recent} emptyLabel="No activity recorded for this company yet." />
          </SectionCard>
        </div>
      </div>

      <CompanyDialog open={editOpen} onOpenChange={setEditOpen} company={company} />

      <ConfirmDialog
        open={toggleOpen}
        onOpenChange={setToggleOpen}
        title={company.active ? `Deactivate ${company.name}?` : `Reactivate ${company.name}?`}
        description={
          company.active
            ? 'Admins are blocked from signing in, the customer demo stops booking for this company, and Voicy stops offering its services. All records are kept.'
            : 'Admins can sign in again, the demo can book for this company, and Voicy resumes on active channels.'
        }
        confirmLabel={company.active ? 'Deactivate company' : 'Reactivate company'}
        cancelLabel={company.active ? 'Keep active' : 'Leave deactivated'}
        destructive={company.active}
        onConfirm={toggleActive}
      />
    </div>
  )
}
