'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { Building2, ChevronRight, Pencil, Plus, Power, RotateCcw } from 'lucide-react'
import { toast } from 'sonner'
import { CompanyDialog } from '@/components/platform/company-dialog'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Pill,
  SearchField,
  SectionCard,
} from '@/components/voicy/ui'
import { companyStats } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { Company } from '@/lib/types'

type StatusFilter = 'all' | 'active' | 'inactive'

const STATUS_ITEMS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Deactivated' },
]

export default function CompaniesPage() {
  const { db, setCompanyActive } = useVoicy()
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [dialog, setDialog] = useState<{ open: boolean; editing: Company | null }>({ open: false, editing: null })
  const [toggleTarget, setToggleTarget] = useState<Company | null>(null)

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return db.companies.filter((company) => {
      if (statusFilter === 'active' && !company.active) return false
      if (statusFilter === 'inactive' && company.active) return false
      if (!q) return true
      return [company.name, company.tagline, company.address, company.email, company.kind].join(' ').toLowerCase().includes(q)
    })
  }, [db.companies, search, statusFilter])

  const toggleActive = () => {
    if (!toggleTarget) return
    const next = !toggleTarget.active
    const result = setCompanyActive(toggleTarget.id, next)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(next ? `${toggleTarget.name} is active again` : `${toggleTarget.name} was deactivated`)
    setToggleTarget(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Companies"
        description="Every business on Voicy. Create companies, edit their details, deactivate a workspace, or open its record to see admins, channels, bookings and transcripts."
        actions={
          <Button size="lg" onClick={() => setDialog({ open: true, editing: null })}>
            <Plus aria-hidden />
            New company
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <SearchField
            label="Search companies"
            placeholder="Search name, address or email"
            value={search}
            onChange={setSearch}
            className="w-full sm:w-72"
          />
          <Select
            items={STATUS_ITEMS}
            value={statusFilter}
            onValueChange={(value) => setStatusFilter((value as StatusFilter) ?? 'all')}
          >
            <SelectTrigger className="w-[9.5rem] bg-card" aria-label="Filter by status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_ITEMS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          Showing {filtered.length} of {db.companies.length} compan{db.companies.length === 1 ? 'y' : 'ies'}
        </p>
      </div>

      <SectionCard bodyClassName="p-0">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={db.companies.length === 0 ? 'No companies yet' : 'No companies match these filters'}
            description={
              db.companies.length === 0
                ? 'Create the first company to give it an AI agent, knowledge base and channels.'
                : 'Try a different search or status filter.'
            }
            action={
              db.companies.length === 0 ? (
                <Button onClick={() => setDialog({ open: true, editing: null })}>
                  <Plus aria-hidden />
                  New company
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch('')
                    setStatusFilter('all')
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4 sm:pl-5">Company</TableHead>
                  <TableHead>Admins</TableHead>
                  <TableHead>Agent</TableHead>
                  <TableHead>Channels</TableHead>
                  <TableHead>Appointments</TableHead>
                  <TableHead>Conversations</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="pr-4 text-right sm:pr-5">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((company) => {
                  const stats = companyStats(db, company.id)
                  const agent = db.agents.find((a) => a.companyId === company.id)
                  return (
                    <TableRow key={company.id}>
                      <TableCell className="pl-4 sm:pl-5">
                        <button
                          type="button"
                          onClick={() => router.push(`/platform/companies/${company.id}`)}
                          className="group flex max-w-[15rem] flex-col text-left"
                        >
                          <span className="truncate text-sm font-medium group-hover:underline">{company.name}</span>
                          <span className="truncate text-xs text-muted-foreground">
                            {company.kind === 'clinic' ? 'Clinic' : 'Salon'}
                            {company.address ? ` · ${company.address}` : ''}
                          </span>
                        </button>
                      </TableCell>
                      <TableCell className="tabular-nums">{stats.admins}</TableCell>
                      <TableCell>
                        {!agent || agent.publishedVersion === null ? (
                          <Pill tone="terracotta">Not published</Pill>
                        ) : agent.status === 'draft' ? (
                          <Pill tone="terracotta">Draft v{agent.publishedVersion + 1}</Pill>
                        ) : (
                          <Pill tone="forest">Published v{agent.publishedVersion}</Pill>
                        )}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        {stats.activeChannels} of {stats.channels} active
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {stats.appointments}
                        <span className="ml-1 text-xs text-muted-foreground">· {stats.upcoming} upcoming</span>
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {stats.openConversations} open
                        {stats.unread > 0 && <span className="ml-1 text-xs text-terracotta">· {stats.unread} unread</span>}
                      </TableCell>
                      <TableCell>
                        {company.active ? <Pill tone="forest">Active</Pill> : <Pill tone="muted">Deactivated</Pill>}
                      </TableCell>
                      <TableCell className="pr-4 sm:pr-5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${company.name}`}
                            title="Edit details"
                            onClick={() => setDialog({ open: true, editing: company })}
                          >
                            <Pencil aria-hidden />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={company.active ? `Deactivate ${company.name}` : `Reactivate ${company.name}`}
                            title={company.active ? 'Deactivate company' : 'Reactivate company'}
                            onClick={() => setToggleTarget(company)}
                          >
                            {company.active ? <Power aria-hidden /> : <RotateCcw aria-hidden />}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/platform/companies/${company.id}`)}
                          >
                            Open
                            <ChevronRight aria-hidden />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </SectionCard>

      <CompanyDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        company={dialog.editing}
        onSaved={(id, created) => {
          if (created) router.push(`/platform/companies/${id}`)
        }}
      />

      <ConfirmDialog
        open={!!toggleTarget}
        onOpenChange={(open) => !open && setToggleTarget(null)}
        title={toggleTarget?.active ? `Deactivate ${toggleTarget.name}?` : `Reactivate ${toggleTarget?.name}?`}
        description={
          toggleTarget?.active
            ? 'Admins at this company will be blocked from signing in, the customer demo will stop booking for it, and Voicy will not offer its services. Existing bookings, transcripts and settings are kept.'
            : 'Admins can sign in again, the customer demo can book for this company, and Voicy resumes answering on its active channels.'
        }
        confirmLabel={toggleTarget?.active ? 'Deactivate company' : 'Reactivate company'}
        cancelLabel={toggleTarget?.active ? 'Keep active' : 'Leave deactivated'}
        destructive={!!toggleTarget?.active}
        onConfirm={toggleActive}
      />
    </div>
  )
}
