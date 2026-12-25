'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { PasswordField } from '@/components/auth/auth-shell'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Field, InlineAlert } from '@/components/voicy/ui'
import { useVoicy } from '@/lib/store'
import type { User } from '@/lib/types'

export function AdminDialog({
  open,
  onOpenChange,
  editing,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: User | null
}) {
  const { db, createAdmin, updateUser } = useVoicy()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [companyId, setCompanyId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  const companyItems = db.companies.map((company) => ({
    value: company.id,
    label: company.active ? company.name : `${company.name} (deactivated)`,
  }))

  useEffect(() => {
    if (!open) return
    setName(editing?.name ?? '')
    setEmail(editing?.email ?? '')
    setPhone(editing?.phone ?? '')
    setCompanyId(editing?.companyId ?? db.companies.find((c) => c.active)?.id ?? db.companies[0]?.id ?? '')
    setPassword('')
    setError(null)
  }, [open, editing, db.companies])

  const isEditing = !!editing

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)

    if (isEditing && editing) {
      const result = updateUser(editing.id, {
        name,
        email,
        phone,
        companyId: companyId || null,
        ...(password ? { password } : {}),
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success(`${name.trim()}’s account updated`)
      onOpenChange(false)
      return
    }

    const result = createAdmin({ name, email, password, phone, companyId })
    if (!result.ok) {
      setError(result.error)
      return
    }
    const company = db.companies.find((c) => c.id === companyId)
    toast.success(`${name.trim()} can now sign in for ${company?.name ?? 'their company'}`)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEditing ? `Edit ${editing?.name}` : 'New company admin'}</DialogTitle>
          <DialogDescription>
            {isEditing
              ? 'Update the admin’s details, reassign their company, or set a new temporary password.'
              : 'Admins sign in at /login and land in the workspace of the company you assign. Only customers can sign up publicly.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="admin-name">
              <Input
                id="admin-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setError(null)
                }}
                placeholder="e.g. Nia Thompson"
                autoComplete="off"
                className="h-9 bg-card"
              />
            </Field>
            <Field label="Phone number" htmlFor="admin-phone">
              <Input
                id="admin-phone"
                type="tel"
                inputMode="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="(555) 014-0000"
                autoComplete="off"
                className="h-9 bg-card"
              />
            </Field>
            <Field label="Email" htmlFor="admin-email" className="sm:col-span-2">
              <Input
                id="admin-email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  setError(null)
                }}
                placeholder="name@company.example"
                autoComplete="off"
                className="h-9 bg-card"
              />
            </Field>
            <Field label="Assigned company" htmlFor="admin-company" className="sm:col-span-2" hint="The admin only sees data for this company.">
              <Select items={companyItems} value={companyId} onValueChange={(value) => setCompanyId((value as string) ?? '')}>
                <SelectTrigger id="admin-company" className="h-9 w-full bg-card" aria-label="Assigned company">
                  <SelectValue placeholder="Choose a company" />
                </SelectTrigger>
                <SelectContent>
                  {companyItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <PasswordField
                id="admin-password"
                label={isEditing ? 'New temporary password (optional)' : 'Temporary password'}
                value={password}
                onChange={(value) => {
                  setPassword(value)
                  setError(null)
                }}
                autoComplete="new-password"
                error={undefined}
                hint={
                  isEditing
                    ? 'Leave blank to keep the current password. At least 8 characters.'
                    : 'At least 8 characters. Share it with the admin directly; they can change it from Profile.'
                }
              />
            </div>
          </div>

          {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {!isEditing && <UserPlus aria-hidden />}
              {isEditing ? 'Save changes' : 'Create admin'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
