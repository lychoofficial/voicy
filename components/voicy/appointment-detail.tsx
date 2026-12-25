'use client'

import { formatDateLong, formatTimeRange, formatTimestamp } from '@/lib/date'
import { companyById } from '@/lib/queries'
import type { Appointment, AppointmentChannel, Database } from '@/lib/types'
import { LabeledValue, Pill } from './ui'

export const APPOINTMENT_CHANNEL_LABEL: Record<AppointmentChannel, string> = {
  voice: 'Voice call',
  whatsapp: 'WhatsApp',
  phone: 'Phone',
  'in-person': 'In person',
}

export const APPOINTMENT_SOURCE_LABEL: Record<Appointment['source'], string> = {
  demo: 'Customer demo',
  staff: 'Added by staff',
  seed: 'Existing booking',
}

export function AppointmentDetail({
  appointment,
  db,
  showCompany = false,
}: {
  appointment: Appointment
  db: Database
  showCompany?: boolean
}) {
  const service = db.services.find((s) => s.id === appointment.serviceId)
  const company = companyById(db, appointment.companyId)
  const conversation = appointment.conversationId
    ? db.conversations.find((c) => c.id === appointment.conversationId)
    : undefined

  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      <LabeledValue label="Customer">
        <span className="font-medium">{appointment.customerName}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{appointment.customerPhone || 'No phone number'}</span>
      </LabeledValue>
      <LabeledValue label="Service">
        <span className="font-medium">{appointment.serviceName}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {appointment.durationMin} min{service ? ` · $${service.price}` : ''}
        </span>
      </LabeledValue>
      <LabeledValue label="When">
        <span className="font-medium">{formatDateLong(appointment.date)}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {formatTimeRange(appointment.time, appointment.durationMin)}
        </span>
      </LabeledValue>
      <LabeledValue label="Channel">
        <span className="font-medium">{APPOINTMENT_CHANNEL_LABEL[appointment.channel]}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{APPOINTMENT_SOURCE_LABEL[appointment.source]}</span>
      </LabeledValue>
      {showCompany && company && (
        <LabeledValue label="Company">
          <span className="font-medium">{company.name}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">{company.kind === 'clinic' ? 'Clinic' : 'Salon'}</span>
        </LabeledValue>
      )}
      <LabeledValue label="Reference">
        <span className="font-mono text-xs">{appointment.reference}</span>
      </LabeledValue>
      <LabeledValue label="Booked">
        <span className="text-xs">{formatTimestamp(appointment.createdAt)}</span>
      </LabeledValue>
      <LabeledValue label="Conversation">
        {conversation ? (
          <Pill tone="forest">Transcript in Inbox</Pill>
        ) : (
          <span className="text-xs text-muted-foreground">No linked conversation</span>
        )}
      </LabeledValue>
      <div className="sm:col-span-2">
        <LabeledValue label="Notes">
          {appointment.notes ? (
            <span className="text-[0.83rem] leading-relaxed">{appointment.notes}</span>
          ) : (
            <span className="text-xs text-muted-foreground">No notes were added.</span>
          )}
        </LabeledValue>
      </div>
    </dl>
  )
}
