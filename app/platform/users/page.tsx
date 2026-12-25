'use client'

import { useMemo, useState } from 'react'
import { Pencil, Plus, Power, RotateCcw, Users } from 'lucide-react'
import { toast } from 'sonner'
import { AdminDialog } from '@/components/platform/user-dialogs'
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
import { dateKey, formatDateMedium, relativeTime } from '@/lib/date'
import { companyName } from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import type { User } from '@/lib/types'
import { ROLE_LABEL } from '@/lib/types'
import { cn } from '@/lib/utils'

type Tab = 'admins' | 'customers'
type StatusFilter = 'all' | 'active' | 'inactive'

const STATUS_ITEMS = [
  { value: 'all', label: 'All statuses' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Deactivated' },
]

export default function UsersPage() {
  const { db, setUserActive } = useVoicy()
  const [tab, setTab] = useState<Tab>('admins')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [companyFilter, setCompanyFilter] = useState('all')
  const [dialog, setDialog] = useState<{ open: boolean; editing: User | null }>({ open: false, editing: null })
  const [toggleTarget, setToggleTarget] = useState<User | null>(null)

  const admins = useMemo(() => db.users.filter((user) => user.role === 'admin'), [db.users])
  const customers = useMemo(() => db.users.filter((user) => user.role === 'customer'), [db.users])

  const companyItems = useMemo(
    () => [{ value: 'all', label: 'All companies' }, ...db.companies.map((c) => ({ value: c.id, label: c.name }))],
    [db.companies],
  )

  const filteredAdmins = useMemo(() => {
    const q = search.trim().toLowerCase()
    return admins.filter((admin) => {
      if (statusFilter === 'active' && !admin.active) return false
      if (statusFilter === 'inactive' && admin.active) return false
      if (companyFilter !== 'all' && admin.companyId !== companyFilter) return false
      if (!q) return true
      return [admin.name, admin.email, admin.phone].join(' ').toLowerCase().includes(q)
    })
  }, [admins, search, statusFilter, companyFilter])

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase()
    return customers.filter((customer) => {
      if (statusFilter === 'active' && !customer.active) return false
      if (statusFilter === 'inactive' && customer.active) return false
      if (!q) return true
      return [customer.name, customer.email, customer.phone].join(' ').toLowerCase().includes(q)
    })
  }, [customers, search, statusFilter])

  const toggleActive = () => {
    if (!toggleTarget) return
    const next = !toggleTarget.active
    const result = setUserActive(toggleTarget.id, next)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(next ? `${toggleTarget.name} can sign in again` : `${toggleTarget.name} was deactivated`)
    setToggleTarget(null)
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setCompanyFilter('all')
  }

  const rows = tab === 'admins' ? filteredAdmins : filteredCustomers
  const total = tab === 'admins' ? admins.length : customers.length

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Users"
        description="Create company admins, assign them to a company, and manage account status. Customers create their own accounts from the public sign-up page and only ever see the customer demo."
        actions={
          <Button size="lg" onClick={() => setDialog({ open: true, editing: null })}>
            <Plus aria-hidden />
            New admin
          </Button>
        }
      />

      <p className="rounded-lg border border-line bg-card px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
        Platform admins are provisioned privately and are not listed here. Public sign-up always creates a customer
        account — admins can only be created from this page.
      </p>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="inline-flex w-fit rounded-lg bg-muted p-0.5" role="group" aria-label="User type">
          {(
            [
              { value: 'admins', label: 'Admins', count: admins.length },
              { value: 'customers', label: 'Customers', count: customers.length },
            ] as const
          ).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={tab === option.value}
              onClick={() => setTab(option.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                tab === option.value ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {option.label}
              <span className="tabular-nums text-muted-foreground">{option.count}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SearchField
            label="Search users"
            placeholder="Search name, email or phone"
            value={search}
            onChange={setSearch}
            className="w-full sm:w-64"
          />
          {tab === 'admins' && (
            <Select
              items={companyItems}
              value={companyFilter}
              onValueChange={(value) => setCompanyFilter((value as string) ?? 'all')}
            >
              <SelectTrigger className="w-[11rem] bg-card" aria-label="Filter by company">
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
          )}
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
      </div>

      <SectionCard bodyClassName="p-0">
        {rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={
              total === 0
                ? tab === 'admins'
                  ? 'No company admins yet'
                  : 'No customer accounts yet'
                : 'No users match these filters'
            }
            description={
              total === 0
                ? tab === 'admins'
                  ? 'Create the first admin and assign them to a company workspace.'
                  : 'Customers can sign up themselves from the public “Create customer account” page.'
                : 'Try a different search, company or status filter.'
            }
            action={
              total === 0 && tab === 'admins' ? (
                <Button onClick={() => setDialog({ open: true, editing: null })}>
                  <Plus aria-hidden />
                  New admin
                </Button>
              ) : total > 0 ? (
                <Button variant="outline" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4 sm:pl-5">{tab === 'admins' ? 'Admin' : 'Customer'}</TableHead>
                  {tab === 'admins' && <TableHead>Company</TableHead>}
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>{tab === 'admins' ? 'Last sign-in' : 'Joined'}</TableHead>
                  <TableHead className="pr-4 text-right sm:pr-5">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((user) => {
                  const lastLogin = user.lastLoginAt
                    ? relativeTime(user.lastLoginAt)
                    : user.role === 'admin'
                      ? 'Never signed in'
                      : 'No sign-in yet'
                  return (
                    <TableRow key={user.id} className={user.active ? undefined : 'opacity-70'}>
                      <TableCell className="pl-4 sm:pl-5">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium">{user.name}</span>
                          <span className="text-xs text-muted-foreground">{user.email}</span>
                        </div>
                      </TableCell>
                      {tab === 'admins' && (
                        <TableCell>
                          <span className="text-sm">{companyName(db, user.companyId)}</span>
                        </TableCell>
                      )}
                      <TableCell className="text-sm whitespace-nowrap">{user.phone || <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell>
                        {user.active ? <Pill tone="forest">Active</Pill> : <Pill tone="muted">Deactivated</Pill>}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        {tab === 'admins' ? lastLogin : formatDateMedium(dateKey(new Date(user.createdAt)))}
                      </TableCell>
                      <TableCell className="pr-4 sm:pr-5">
                        <div className="flex items-center justify-end gap-1">
                          {tab === 'admins' && user.active && (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Edit ${user.name}`}
                              title="Edit admin and company assignment"
                              onClick={() => setDialog({ open: true, editing: user })}
                            >
                              <Pencil aria-hidden />
                            </Button>
                          )}
                          <Button
                            variant={user.active ? 'ghost' : 'outline'}
                            size={user.active ? 'icon-sm' : 'sm'}
                            aria-label={user.active ? `Deactivate ${user.name}` : `Reactivate ${user.name}`}
                            title={user.active ? `Deactivate ${ROLE_LABEL[user.role].toLowerCase()}` : 'Reactivate account'}
                            onClick={() => setToggleTarget(user)}
                          >
                            {user.active ? <Power aria-hidden /> : <RotateCcw aria-hidden />}
                            {!user.active && 'Reactivate'}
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

      <AdminDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        editing={dialog.editing}
      />

      <ConfirmDialog
        open={!!toggleTarget}
        onOpenChange={(open) => !open && setToggleTarget(null)}
        title={toggleTarget?.active ? `Deactivate ${toggleTarget.name}?` : `Reactivate ${toggleTarget?.name}?`}
        description={
          toggleTarget?.active
            ? toggleTarget.role === 'admin'
              ? 'They will be blocked from signing in at /login. Their company stays active and their past bookings and replies stay on record.'
              : 'They will no longer be able to sign in to the customer demo. Demo bookings they made stay in the company records.'
            : toggleTarget?.role === 'admin'
              ? 'They can sign in again and will land in their assigned company workspace.'
              : 'They can sign in again and use the customer demo.'
        }
        confirmLabel={toggleTarget?.active ? 'Deactivate account' : 'Reactivate account'}
        cancelLabel={toggleTarget?.active ? 'Keep active' : 'Leave deactivated'}
        destructive={!!toggleTarget?.active}
        onConfirm={toggleActive}
      />
    </div>
  )
}
