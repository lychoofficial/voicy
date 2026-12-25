'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Bot, ChevronRight, Clock, Languages, PhoneForwarded, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import { EmptyState, PageHeader, Pill, SearchField, SectionCard } from '@/components/voicy/ui'
import { relativeTime } from '@/lib/date'
import { agentHasUnpublishedChanges, companyById, companyName, companyServices } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import { cn } from '@/lib/utils'

export default function AgentsPage() {
  const { db } = useVoicy()
  const { scopedCompanyId } = usePlatformScope()
  const [search, setSearch] = useState('')

  const scopedCompany = companyById(db, scopedCompanyId)

  const agents = useMemo(() => {
    const q = search.trim().toLowerCase()
    return db.agents
      .filter((agent) => (scopedCompanyId ? agent.companyId === scopedCompanyId : true))
      .filter((agent) => {
        if (!q) return true
        return `${agent.config.name} ${companyName(db, agent.companyId)}`.toLowerCase().includes(q)
      })
      .sort((a, b) => companyName(db, a.companyId).localeCompare(companyName(db, b.companyId)))
  }, [db, scopedCompanyId, search])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={scopedCompany ? 'Company scope' : 'Platform-wide view'}
        title="AI Agents"
        description={
          scopedCompany
            ? `Agents for ${scopedCompany.name}. Configure instructions, services, hours, booking rules and handoff — then test before publishing.`
            : 'Every Voicy agent on the platform. Configure instructions, services, hours, booking rules and handoff, test a draft, then publish it. Drafts never affect customers until published.'
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchField
          label="Search agents"
          placeholder="Search agent or company"
          value={search}
          onChange={setSearch}
          className="w-full sm:w-72"
        />
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {agents.length} agent{agents.length === 1 ? '' : 's'}
          {scopedCompany ? ` for ${scopedCompany.name}` : ' across the platform'}
        </p>
      </div>

      {agents.length === 0 ? (
        <SectionCard>
          <EmptyState
            icon={Bot}
            title="No agents match this view"
            description={
              search
                ? 'Try a different search, or switch the company scope in the sidebar.'
                : 'Create a company to give it a draft agent, or change the company scope in the sidebar.'
            }
            action={
              search ? (
                <Button variant="outline" onClick={() => setSearch('')}>
                  Clear search
                </Button>
              ) : (
                <Button render={<Link href="/platform/companies" />}>Go to companies</Button>
              )
            }
          />
        </SectionCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => {
            const company = companyById(db, agent.companyId)
            const services = company ? companyServices(db, company.id) : []
            const hasDraft = agentHasUnpublishedChanges(agent)
            const isLive = agent.publishedVersion !== null && !hasDraft
            return (
              <article
                key={agent.id}
                className="flex flex-col rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(36,38,34,0.04)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-forest-soft text-primary">
                      <Sparkles className="size-4" aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold">{agent.config.name}</h2>
                      <p className="truncate text-xs text-muted-foreground">
                        {company?.name ?? 'Unknown company'}
                      </p>
                    </div>
                  </div>
                  {isLive ? (
                    <Pill tone="forest">Published v{agent.publishedVersion}</Pill>
                  ) : agent.publishedVersion === null ? (
                    <Pill tone="terracotta">Not published</Pill>
                  ) : (
                    <Pill tone="terracotta">Draft changes</Pill>
                  )}
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                  {'\u201c'}
                  {agent.config.greeting}
                  {'\u201d'}
                </p>

                <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="size-3.5 shrink-0" aria-hidden />
                    <dt className="sr-only">Booking duration</dt>
                    <dd>
                      <span className="font-medium text-foreground">{agent.config.bookingDurationMin} min</span> bookings
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <dt className="sr-only">Capacity per slot</dt>
                    <dd>
                      <span className="font-medium text-foreground">{agent.config.capacityPerSlot}</span> per slot
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <dt className="sr-only">Enabled services</dt>
                    <dd>
                      <span className="font-medium text-foreground">{agent.config.services.length}</span> of {services.length} services
                    </dd>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Languages className="size-3.5 shrink-0" aria-hidden />
                    <dt className="sr-only">Languages</dt>
                    <dd className="truncate">{agent.config.languages.join(', ')}</dd>
                  </div>
                  <div className="col-span-2 flex items-center gap-1.5 text-muted-foreground">
                    <PhoneForwarded className="size-3.5 shrink-0" aria-hidden />
                    <dt className="sr-only">Handoff</dt>
                    <dd>
                      Handoff {agent.config.handoff.enabled ? 'on' : 'off'} ·{' '}
                      {agent.publishedVersion === null
                        ? 'no live version yet'
                        : `live version v${agent.publishedVersion}`}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="text-[11px] text-muted-foreground">Updated {relativeTime(agent.updatedAt)}</span>
                  <div className="flex items-center gap-1.5">
                    {company && (
                      <Button variant="ghost" size="sm" render={<Link href={`/platform/companies/${company.id}`} />}>
                        Company
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant={hasDraft || agent.publishedVersion === null ? 'default' : 'outline'}
                      render={<Link href={`/platform/agents/${agent.id}`} />}
                    >
                      Configure
                      <ChevronRight aria-hidden />
                    </Button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <p className={cn('text-xs leading-relaxed text-muted-foreground')}>
        Tip: a published agent is what customers actually talk to in the demo and on live channels. Saving edits creates
        a draft; publishing bumps the version and records it in history.
      </p>
    </div>
  )
}
