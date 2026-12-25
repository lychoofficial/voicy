'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Building2 } from 'lucide-react'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Field, InlineAlert } from '@/components/voicy/ui'
import { useVoicy } from '@/lib/store'
import type { Company, CompanyKind } from '@/lib/types'

const KIND_ITEMS = [
  { value: 'clinic', label: 'Clinic' },
  { value: 'salon', label: 'Salon' },
]

export function CompanyDialog({
  open,
  onOpenChange,
  company,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  company: Company | null
  onSaved?: (id: string, created: boolean) => void
}) {
  const { createCompany, updateCompany } = useVoicy()
  const [name, setName] = useState('')
  const [kind, setKind] = useState<CompanyKind>('clinic')
  const [tagline, setTagline] = useState('')
  const [address, setAddress] = useState('')
  const [phone, setPhone] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setName(company?.name ?? '')
    setKind(company?.kind ?? 'clinic')
    setTagline(company?.tagline ?? '')
    setAddress(company?.address ?? '')
    setPhone(company?.phone ?? '')
    setWhatsapp(company?.whatsapp ?? '')
    setEmail(company?.email ?? '')
    setError(null)
  }, [open, company])

  const editing = !!company

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    if (name.trim().length < 2) {
      setError('Enter a company name.')
      return
    }

    if (editing && company) {
      const result = updateCompany(company.id, { name, kind, tagline, address, phone, whatsapp, email })
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success(`${name.trim()} updated`)
      onSaved?.(company.id, false)
      onOpenChange(false)
      return
    }

    const result = createCompany({ name, kind, tagline, address, phone, whatsapp, email })
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success(`${name.trim()} created with a draft agent, knowledge base and two simulated channels`)
    onSaved?.(result.id ?? '', true)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? `Edit ${company?.name}` : 'New company'}</DialogTitle>
          <DialogDescription>
            {editing
              ? 'Changes apply everywhere this company appears: workspaces, agents, bookings and the demo.'
              : 'A new company starts with default business hours, two starter services, a draft AI agent, an empty knowledge base and two simulated channels.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company name" htmlFor="company-name" className="sm:col-span-2">
              <Input
                id="company-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value)
                  setError(null)
                }}
                placeholder="e.g. Riverbend Physio"
                className="h-9 bg-card"
                autoComplete="off"
              />
            </Field>
            <Field label="Type" htmlFor="company-kind">
              <Select items={KIND_ITEMS} value={kind} onValueChange={(value) => setKind((value as CompanyKind) ?? 'clinic')}>
                <SelectTrigger id="company-kind" className="h-9 w-full bg-card" aria-label="Company type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {KIND_ITEMS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Company email" htmlFor="company-email">
              <Input
                id="company-email"
                type="email"
                inputMode="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="hello@business.example"
                className="h-9 bg-card"
                autoComplete="off"
              />
            </Field>
            <Field label="Short description" htmlFor="company-tagline" className="sm:col-span-2">
              <Textarea
                id="company-tagline"
                value={tagline}
                onChange={(event) => setTagline(event.target.value)}
                rows={2}
                placeholder="One line customers would recognise."
                className="bg-card"
              />
            </Field>
            <Field label="Address" htmlFor="company-address" className="sm:col-span-2">
              <Input
                id="company-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Street, district"
                className="h-9 bg-card"
                autoComplete="off"
              />
            </Field>
            <Field label="Voice number" htmlFor="company-phone" hint="Used as the initial voice channel.">
              <Input
                id="company-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="(555) 014-0000"
                className="h-9 bg-card"
                autoComplete="off"
              />
            </Field>
            <Field label="WhatsApp number" htmlFor="company-whatsapp" hint="Defaults to the voice number if empty.">
              <Input
                id="company-whatsapp"
                type="tel"
                value={whatsapp}
                onChange={(event) => setWhatsapp(event.target.value)}
                placeholder="(555) 014-0001"
                className="h-9 bg-card"
                autoComplete="off"
              />
            </Field>
          </div>

          {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {!editing && <Building2 aria-hidden />}
              {editing ? 'Save changes' : 'Create company'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
