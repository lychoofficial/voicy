import { addDays, dateKey } from './date'
import type {
  Activity,
  Agent,
  AgentConfig,
  Appointment,
  AppointmentChannel,
  AppointmentStatus,
  Channel,
  Company,
  CompanyHours,
  Conversation,
  Database,
  Faq,
  Knowledge,
  Message,
  MessageRole,
  ServiceItem,
  User,
} from './types'

export const DEMO_ACCOUNTS = [
  {
    role: 'Platform admin',
    name: 'Lena Voss',
    email: 'platform@voicy.demo',
    password: 'platform2026',
    note: 'Voicy operations console',
  },
  {
    role: 'Company admin',
    name: 'Amara Okafor',
    email: 'amara@northside.demo',
    password: 'northside2026',
    note: 'Northside Family Clinic workspace',
  },
  {
    role: 'Company admin',
    name: 'Sofia Marchetti',
    email: 'sofia@lumen.demo',
    password: 'lumen2026',
    note: 'Lumen Hair Studio workspace',
  },
  {
    role: 'Customer',
    name: 'Riley Morgan',
    email: 'customer@voicy.demo',
    password: 'customer2026',
    note: 'Customer demo with simulated calls',
  },
]

const closed = null

function hours(week: Partial<Record<0 | 1 | 2 | 3 | 4 | 5 | 6, [string, string]>>): CompanyHours {
  const base: CompanyHours = { 0: closed, 1: closed, 2: closed, 3: closed, 4: closed, 5: closed, 6: closed }
  for (const key of Object.keys(week) as unknown as (0 | 1 | 2 | 3 | 4 | 5 | 6)[]) {
    const value = week[key]
    base[key] = value ? { open: value[0], close: value[1] } : null
  }
  return base
}

export function defaultHours(): CompanyHours {
  return hours({
    1: ['09:00', '17:00'],
    2: ['09:00', '17:00'],
    3: ['09:00', '17:00'],
    4: ['09:00', '17:00'],
    5: ['09:00', '17:00'],
    6: ['10:00', '14:00'],
  })
}

const NORTHSIDE_HOURS = hours({
  1: ['08:00', '17:00'],
  2: ['08:00', '17:00'],
  3: ['08:00', '17:00'],
  4: ['08:00', '17:00'],
  5: ['08:00', '17:00'],
  6: ['09:00', '13:00'],
})

const LUMEN_HOURS = hours({
  1: ['09:00', '19:00'],
  2: ['09:00', '19:00'],
  3: ['09:00', '19:00'],
  4: ['09:00', '19:00'],
  5: ['09:00', '19:00'],
  6: ['09:00', '17:00'],
})

const CEDAR_HOURS = hours({
  1: ['07:30', '16:00'],
  2: ['07:30', '16:00'],
  3: ['07:30', '16:00'],
  4: ['07:30', '16:00'],
  5: ['08:00', '13:00'],
})

function cloneHours(h: CompanyHours): CompanyHours {
  return JSON.parse(JSON.stringify(h)) as CompanyHours
}

function minutesAfter(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60000).toISOString()
}

function at(dayOffset: number, time: string, minutesAgo = 0): string {
  const base = new Date()
  const [h, m] = time.split(':').map(Number)
  const d = addDays(base, dayOffset)
  d.setHours(h, m, 0, 0)
  return new Date(d.getTime() - minutesAgo * 60000).toISOString()
}

export function createSeedDatabase(): Database {
  const now = new Date()
  const nowIso = now.toISOString()
  const day = (offset: number) => dateKey(addDays(now, offset))
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    return h * 60 + m
  }
  // Relative seed days land on the nearest day the business is actually open for that time.
  const findDay = (
    companyHours: CompanyHours,
    offset: number,
    time: string,
    durationMin: number,
    direction: 1 | -1 = 1,
  ) => {
    let n = offset
    for (let i = 0; i < 14; i++) {
      const key = day(n)
      const [y, m, d] = key.split('-').map(Number)
      const hours = companyHours[new Date(y, m - 1, d).getDay() as 0 | 1 | 2 | 3 | 4 | 5 | 6]
      if (hours && toMin(hours.open) <= toMin(time) && toMin(time) + durationMin <= toMin(hours.close)) return key
      n += direction
    }
    return day(offset)
  }

  const companies: Company[] = [
    {
      id: 'c_northside',
      name: 'Northside Family Clinic',
      kind: 'clinic',
      tagline: 'Family medicine in the heart of Northside.',
      address: '48 Alder Street, Northside',
      phone: '(555) 014-2200',
      whatsapp: '(555) 014-2201',
      email: 'hello@northsideclinic.example',
      active: true,
      createdAt: '2025-03-12T09:00:00.000Z',
      hours: cloneHours(NORTHSIDE_HOURS),
      display: {
        greeting: 'Northside Family Clinic, this is Voicy. How can I help you today?',
        bookingNotice: 'Please arrive ten minutes early and bring a photo ID.',
        notifyEmail: 'frontdesk@northsideclinic.example',
        timezone: 'America/New_York',
      },
    },
    {
      id: 'c_lumen',
      name: 'Lumen Hair Studio',
      kind: 'salon',
      tagline: 'Colour, cuts and calm in the Old Quarter.',
      address: '9 Wren Lane, Old Quarter',
      phone: '(555) 014-3310',
      whatsapp: '(555) 014-3311',
      email: 'studio@lumenhair.example',
      active: true,
      createdAt: '2025-05-02T09:00:00.000Z',
      hours: cloneHours(LUMEN_HOURS),
      display: {
        greeting: 'Lumen Hair Studio, this is Voicy. Booking a visit?',
        bookingNotice: 'Colour services need a patch test 48 hours before your first appointment.',
        notifyEmail: 'desk@lumenhair.example',
        timezone: 'America/New_York',
      },
    },
    {
      id: 'c_cedar',
      name: 'Cedar Dental Care',
      kind: 'clinic',
      tagline: 'Gentle dentistry for the whole family.',
      address: '112 Cedar Avenue, Brookfield',
      phone: '(555) 014-4420',
      whatsapp: '(555) 014-4421',
      email: 'care@cedardental.example',
      active: true,
      createdAt: '2025-07-19T09:00:00.000Z',
      hours: cloneHours(CEDAR_HOURS),
      display: {
        greeting: 'Cedar Dental Care, this is Voicy. How can I help today?',
        bookingNotice: 'Bring your insurance card and arrive five minutes before your slot.',
        notifyEmail: 'reception@cedardental.example',
        timezone: 'America/New_York',
      },
    },
  ]

  const users: User[] = [
    {
      id: 'u_platform',
      name: 'Lena Voss',
      email: 'platform@voicy.demo',
      password: 'platform2026',
      role: 'platform-admin',
      companyId: null,
      phone: '(555) 010-0001',
      active: true,
      createdAt: '2025-01-08T09:00:00.000Z',
      lastLoginAt: at(0, '08:10'),
      preferences: { bookingAlerts: true, handoffAlerts: true, dailyDigest: true },
    },
    {
      id: 'u_admin_northside',
      name: 'Amara Okafor',
      email: 'amara@northside.demo',
      password: 'northside2026',
      role: 'admin',
      companyId: 'c_northside',
      phone: '(555) 014-2210',
      active: true,
      createdAt: '2025-03-14T09:00:00.000Z',
      lastLoginAt: at(-1, '16:40'),
      preferences: { bookingAlerts: true, handoffAlerts: true, dailyDigest: false },
    },
    {
      id: 'u_admin_lumen',
      name: 'Sofia Marchetti',
      email: 'sofia@lumen.demo',
      password: 'lumen2026',
      role: 'admin',
      companyId: 'c_lumen',
      phone: '(555) 014-3315',
      active: true,
      createdAt: '2025-05-04T09:00:00.000Z',
      lastLoginAt: at(-1, '11:20'),
      preferences: { bookingAlerts: true, handoffAlerts: true, dailyDigest: true },
    },
    {
      id: 'u_admin_cedar',
      name: 'Devon Clarke',
      email: 'devon@cedar.demo',
      password: 'cedar2026',
      role: 'admin',
      companyId: 'c_cedar',
      phone: '(555) 014-4425',
      active: true,
      createdAt: '2025-07-21T09:00:00.000Z',
      lastLoginAt: at(-2, '09:05'),
      preferences: { bookingAlerts: true, handoffAlerts: false, dailyDigest: true },
    },
    {
      id: 'u_admin_cedar_old',
      name: 'Jonah Price',
      email: 'jonah@cedar.demo',
      password: 'cedar2026',
      role: 'admin',
      companyId: 'c_cedar',
      phone: '(555) 014-4426',
      active: false,
      createdAt: '2025-08-01T09:00:00.000Z',
      lastLoginAt: '2025-11-18T14:12:00.000Z',
      preferences: { bookingAlerts: false, handoffAlerts: false, dailyDigest: false },
    },
    {
      id: 'u_customer_riley',
      name: 'Riley Morgan',
      email: 'customer@voicy.demo',
      password: 'customer2026',
      role: 'customer',
      companyId: null,
      phone: '(555) 019-7742',
      active: true,
      createdAt: '2025-11-02T09:00:00.000Z',
      lastLoginAt: at(-1, '18:22'),
      preferences: { bookingAlerts: true, handoffAlerts: false, dailyDigest: false },
    },
    {
      id: 'u_customer_elena',
      name: 'Elena Torres',
      email: 'elena@example.com',
      password: 'customer2026',
      role: 'customer',
      companyId: null,
      phone: '(555) 019-8821',
      active: true,
      createdAt: '2025-12-01T09:00:00.000Z',
      lastLoginAt: at(-3, '10:30'),
      preferences: { bookingAlerts: true, handoffAlerts: false, dailyDigest: false },
    },
  ]

  const services: ServiceItem[] = [
    { id: 'svc_n1', companyId: 'c_northside', name: 'New patient consultation', durationMin: 30, price: 95, description: 'Meet a GP, review your history and build a care plan.' },
    { id: 'svc_n2', companyId: 'c_northside', name: 'Follow-up visit', durationMin: 15, price: 55, description: 'A short check-in after treatment or a test result.' },
    { id: 'svc_n3', companyId: 'c_northside', name: 'Vaccination appointment', durationMin: 20, price: 35, description: 'Travel and seasonal vaccines, given by a nurse.' },
    { id: 'svc_n4', companyId: 'c_northside', name: 'Travel health consult', durationMin: 30, price: 80, description: 'Destination-specific advice and prescriptions.' },
    { id: 'svc_l1', companyId: 'c_lumen', name: 'Haircut & finish', durationMin: 45, price: 70, description: 'Consultation, cut, wash and finish.' },
    { id: 'svc_l2', companyId: 'c_lumen', name: 'Colour consultation', durationMin: 30, price: 25, description: 'Patch test, tone plan and a written quote.' },
    { id: 'svc_l3', companyId: 'c_lumen', name: 'Root touch-up', durationMin: 60, price: 95, description: 'Regrowth colour with gloss and blow-dry.' },
    { id: 'svc_l4', companyId: 'c_lumen', name: 'Blow-dry', durationMin: 30, price: 40, description: 'Wash, blow-dry and styling.' },
    { id: 'svc_c1', companyId: 'c_cedar', name: 'Check-up & clean', durationMin: 45, price: 120, description: 'Exam, scale and polish with a hygienist.' },
    { id: 'svc_c2', companyId: 'c_cedar', name: 'Emergency dental visit', durationMin: 30, price: 85, description: 'Same-day assessment for pain or a broken tooth.' },
    { id: 'svc_c3', companyId: 'c_cedar', name: 'Whitening consultation', durationMin: 20, price: 30, description: 'Shade assessment and a take-home whitening plan.' },
  ]

  const agentConfigs: Record<string, AgentConfig> = {
    c_northside: {
      name: 'Northside Reception',
      greeting: 'Northside Family Clinic, this is Voicy. How can I help you today?',
      instructions:
        'You are the receptionist for Northside Family Clinic. Help callers book, reschedule or cancel appointments, answer questions about services and opening hours, and hand urgent clinical concerns to a person immediately. Never give medical advice or diagnose. Confirm the patient name, service, date and time before booking. Keep replies under two sentences.',
      services: ['New patient consultation', 'Follow-up visit', 'Vaccination appointment', 'Travel health consult'],
      hours: cloneHours(NORTHSIDE_HOURS),
      bookingDurationMin: 30,
      capacityPerSlot: 2,
      languages: ['English', 'Spanish'],
      handoff: {
        enabled: true,
        trigger: 'The caller describes chest pain, difficulty breathing, or asks to speak with a clinician.',
        transferTo: '(555) 014-2200',
      },
    },
    c_lumen: {
      name: 'Lumen Front Desk',
      greeting: 'Lumen Hair Studio, this is Voicy. Booking a visit?',
      instructions:
        'You are the front desk for Lumen Hair Studio. Book cuts, colour and styling appointments, explain the patch test policy for first-time colour clients, and hand stylist requests or colour changes to the team. Always read back the stylist service name, date and time before confirming.',
      services: ['Haircut & finish', 'Colour consultation', 'Root touch-up', 'Blow-dry'],
      hours: cloneHours(LUMEN_HOURS),
      bookingDurationMin: 45,
      capacityPerSlot: 1,
      languages: ['English', 'Portuguese'],
      handoff: {
        enabled: true,
        trigger: 'The customer asks for a specific stylist or wants to change an existing colour appointment.',
        transferTo: '(555) 014-3310',
      },
    },
    c_cedar: {
      name: 'Cedar Dental Desk',
      greeting: 'Cedar Dental Care, this is Voicy. How can I help today?',
      instructions:
        'You are the receptionist for Cedar Dental Care. Book check-ups, hygiene visits and emergency assessments, explain what to bring to a first visit, and take a message for the clinical team when someone is in severe pain. Do not offer dental advice.',
      services: ['Check-up & clean', 'Emergency dental visit', 'Whitening consultation'],
      hours: cloneHours(CEDAR_HOURS),
      bookingDurationMin: 30,
      capacityPerSlot: 2,
      languages: ['English'],
      handoff: {
        enabled: false,
        trigger: 'The caller reports severe swelling or facial trauma.',
        transferTo: '(555) 014-4420',
      },
    },
  }

  const agents: Agent[] = [
    {
      id: 'agt_northside',
      companyId: 'c_northside',
      status: 'published',
      publishedVersion: 2,
      config: agentConfigs.c_northside,
      updatedAt: at(-2, '16:05'),
      versions: [
        {
          version: 1,
          savedAt: at(-21, '10:15'),
          note: 'Initial launch configuration',
          snapshot: {
            ...agentConfigs.c_northside,
            greeting: 'Northside Family Clinic, how may I direct your call?',
            instructions: 'Answer calls for Northside Family Clinic and book appointments when asked.',
          },
        },
        {
          version: 2,
          savedAt: at(-2, '16:05'),
          note: 'Added travel health consult and urgent handoff rules',
          snapshot: agentConfigs.c_northside,
        },
      ],
    },
    {
      id: 'agt_lumen',
      companyId: 'c_lumen',
      status: 'published',
      publishedVersion: 1,
      config: agentConfigs.c_lumen,
      updatedAt: at(-6, '11:42'),
      versions: [
        {
          version: 1,
          savedAt: at(-6, '11:42'),
          note: 'Initial launch configuration',
          snapshot: agentConfigs.c_lumen,
        },
      ],
    },
    {
      id: 'agt_cedar',
      companyId: 'c_cedar',
      status: 'draft',
      publishedVersion: 1,
      config: {
        ...agentConfigs.c_cedar,
        instructions: `${agentConfigs.c_cedar.instructions} Offer the whitening consultation as an add-on after a check-up.`,
      },
      updatedAt: at(0, '08:20'),
      versions: [
        {
          version: 1,
          savedAt: at(-9, '14:30'),
          note: 'Initial launch configuration',
          snapshot: agentConfigs.c_cedar,
        },
      ],
    },
  ]

  const faq = (id: string, question: string, answer: string): Faq => ({ id, question, answer })

  const knowledge: Knowledge[] = [
    {
      companyId: 'c_northside',
      updatedAt: at(-4, '09:30'),
      instructions:
        'Always confirm the patient is booking for themselves or a dependent. Mention the booking notice once per conversation.',
      serviceInfo:
        'Same-day slots are released at 08:00. New patient consultations take 30 minutes. Vaccination appointments are given by the practice nurse. Parking is available behind the building on Alder Street.',
      policies:
        'Cancel or reschedule at least 24 hours before the appointment. A $25 fee applies to missed appointments. Bring a photo ID and your insurance card.',
      faqs: [
        faq('faq_n1', 'Do you accept new patients?', 'Yes. Book a new patient consultation and the team will match you with the next available GP.'),
        faq('faq_n2', 'Are you open on Saturdays?', 'We are open Saturday mornings from 9:00 AM to 1:00 PM.'),
        faq('faq_n3', 'Can I get a travel vaccine?', 'Yes. Book a travel health consult and the nurse will confirm which vaccines you need.'),
        faq('faq_n4', 'How do I get my test results?', 'Results are shared at a follow-up visit or by a call from the clinical team.'),
      ],
    },
    {
      companyId: 'c_lumen',
      updatedAt: at(-7, '15:10'),
      instructions:
        'For first-time colour clients, mention the patch test and offer the colour consultation before any colour service.',
      serviceInfo:
        'A colour consultation includes a patch test and a written quote. Root touch-ups take about an hour. The studio is a two-minute walk from Wren Lane tram stop.',
      policies:
        'Please arrive with clean, dry hair. Cancellations within 12 hours are charged at 50% of the service price.',
      faqs: [
        faq('faq_l1', 'Do I need a patch test for colour?', 'Yes, if it is your first colour service with us. The patch test is done at a colour consultation 48 hours in advance.'),
        faq('faq_l2', 'Can I book a stylist by name?', 'Voicy can pass your request to the studio team, who will confirm availability and call you back.'),
        faq('faq_l3', 'Is there parking nearby?', 'Yes, the Old Quarter car park is a three-minute walk away.'),
      ],
    },
    {
      companyId: 'c_cedar',
      updatedAt: at(-11, '10:00'),
      instructions:
        'Ask whether the caller is experiencing pain before booking an emergency visit. Never diagnose.',
      serviceInfo:
        'Check-ups last 45 minutes and include a scale and polish. Emergency visits are for pain, swelling or a broken tooth. The practice is step-free from the Cedar Avenue entrance.',
      policies:
        'Please bring your insurance card. We ask for 24 hours notice to change a routine appointment.',
      faqs: [
        faq('faq_c1', 'How long does a check-up take?', 'About 45 minutes, including a scale and polish with the hygienist.'),
        faq('faq_c2', 'Do you see children?', 'Yes. Book a check-up and let us know the child’s age when confirming.'),
        faq('faq_c3', 'What should I do about a broken tooth?', 'Ask for the next emergency dental visit. Voicy will flag it for the clinical team.'),
      ],
    },
  ]

  const channels: Channel[] = [
    { id: 'ch_n_voice', companyId: 'c_northside', type: 'voice', status: 'active', simulated: true, identifier: '(555) 014-2200', updatedAt: at(-12, '09:00') },
    { id: 'ch_n_wa', companyId: 'c_northside', type: 'whatsapp', status: 'active', simulated: true, identifier: '(555) 014-2201', updatedAt: at(-12, '09:00') },
    { id: 'ch_l_voice', companyId: 'c_lumen', type: 'voice', status: 'active', simulated: true, identifier: '(555) 014-3310', updatedAt: at(-9, '09:00') },
    { id: 'ch_l_wa', companyId: 'c_lumen', type: 'whatsapp', status: 'active', simulated: true, identifier: '(555) 014-3311', updatedAt: at(-9, '09:00') },
    { id: 'ch_c_voice', companyId: 'c_cedar', type: 'voice', status: 'active', simulated: true, identifier: '(555) 014-4420', updatedAt: at(-15, '09:00') },
    { id: 'ch_c_wa', companyId: 'c_cedar', type: 'whatsapp', status: 'paused', simulated: true, identifier: '(555) 014-4421', updatedAt: at(-3, '17:45') },
  ]

  let apptSeq = 1200
  const mkAppt = (input: {
    companyId: string
    customerName: string
    customerPhone: string
    serviceId: string
    serviceName: string
    date: string
    time: string
    durationMin: number
    status: AppointmentStatus
    channel: AppointmentChannel
    source?: Appointment['source']
    conversationId?: string | null
    notes?: string
    createdAt?: string
  }): Appointment => {
    apptSeq += 7
    const stamp = input.createdAt ?? at(-2, '10:00')
    return {
      id: `apt_${apptSeq}`,
      reference: `VC-${apptSeq}`,
      companyId: input.companyId,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      serviceId: input.serviceId,
      serviceName: input.serviceName,
      date: input.date,
      time: input.time,
      durationMin: input.durationMin,
      status: input.status,
      channel: input.channel,
      source: input.source ?? 'seed',
      conversationId: input.conversationId ?? null,
      notes: input.notes ?? '',
      createdAt: stamp,
      updatedAt: stamp,
    }
  }

  const appointments: Appointment[] = [
    // Northside — today
    mkAppt({ companyId: 'c_northside', customerName: 'Maya Rodriguez', customerPhone: '(555) 016-1204', serviceId: 'svc_n2', serviceName: 'Follow-up visit', date: day(0), time: '09:00', durationMin: 15, status: 'confirmed', channel: 'whatsapp', conversationId: 'cnv_n_maya', notes: 'Blood test results to review.', createdAt: at(-3, '09:12') }),
    mkAppt({ companyId: 'c_northside', customerName: 'Daniel Whitfield', customerPhone: '(555) 016-3318', serviceId: 'svc_n1', serviceName: 'New patient consultation', date: day(0), time: '10:30', durationMin: 30, status: 'confirmed', channel: 'voice', conversationId: 'cnv_n_daniel', createdAt: at(-4, '14:05') }),
    mkAppt({ companyId: 'c_northside', customerName: 'Priya Shah', customerPhone: '(555) 016-4471', serviceId: 'svc_n3', serviceName: 'Vaccination appointment', date: day(0), time: '13:00', durationMin: 20, status: 'pending', channel: 'whatsapp', conversationId: 'cnv_n_priya', notes: 'Requested a typhoid vaccine for travel.', createdAt: at(0, '09:40') }),
    mkAppt({ companyId: 'c_northside', customerName: 'Tom Becker', customerPhone: '(555) 016-5520', serviceId: 'svc_n2', serviceName: 'Follow-up visit', date: day(0), time: '15:30', durationMin: 15, status: 'confirmed', channel: 'voice', createdAt: at(-2, '11:50') }),
    mkAppt({ companyId: 'c_northside', customerName: 'Grace Lin', customerPhone: '(555) 016-8890', serviceId: 'svc_n4', serviceName: 'Travel health consult', date: findDay(NORTHSIDE_HOURS, 1, '09:30', 30, 1), time: '09:30', durationMin: 30, status: 'confirmed', channel: 'whatsapp', createdAt: at(-1, '13:20') }),
    mkAppt({ companyId: 'c_northside', customerName: 'Owen Hart', customerPhone: '(555) 016-9912', serviceId: 'svc_n1', serviceName: 'New patient consultation', date: findDay(NORTHSIDE_HOURS, 2, '11:00', 30, 1), time: '11:00', durationMin: 30, status: 'confirmed', channel: 'voice', createdAt: at(-1, '16:10') }),
    mkAppt({ companyId: 'c_northside', customerName: 'Ruth Adeyemi', customerPhone: '(555) 016-7745', serviceId: 'svc_n3', serviceName: 'Vaccination appointment', date: findDay(NORTHSIDE_HOURS, -2, '10:00', 20, -1), time: '10:00', durationMin: 20, status: 'completed', channel: 'voice', createdAt: at(-6, '10:35') }),
    mkAppt({ companyId: 'c_northside', customerName: 'Marcus Bell', customerPhone: '(555) 016-6631', serviceId: 'svc_n2', serviceName: 'Follow-up visit', date: findDay(NORTHSIDE_HOURS, -1, '14:00', 15, -1), time: '14:00', durationMin: 15, status: 'cancelled', channel: 'whatsapp', notes: 'Cancelled by patient.', createdAt: at(-5, '12:00') }),

    // Lumen — today
    mkAppt({ companyId: 'c_lumen', customerName: 'Chloe Martin', customerPhone: '(555) 017-2231', serviceId: 'svc_l1', serviceName: 'Haircut & finish', date: day(0), time: '10:00', durationMin: 45, status: 'confirmed', channel: 'whatsapp', conversationId: 'cnv_l_chloe', createdAt: at(-2, '17:10') }),
    mkAppt({ companyId: 'c_lumen', customerName: 'Isabelle Laurent', customerPhone: '(555) 017-3890', serviceId: 'svc_l3', serviceName: 'Root touch-up', date: day(0), time: '12:30', durationMin: 60, status: 'confirmed', channel: 'voice', conversationId: 'cnv_l_isabelle', createdAt: at(-1, '10:02') }),
    mkAppt({ companyId: 'c_lumen', customerName: 'Grace Liu', customerPhone: '(555) 017-4412', serviceId: 'svc_l4', serviceName: 'Blow-dry', date: day(0), time: '16:00', durationMin: 30, status: 'pending', channel: 'whatsapp', conversationId: 'cnv_l_grace', notes: 'Asked about moving to 17:00.', createdAt: at(0, '09:15') }),
    mkAppt({ companyId: 'c_lumen', customerName: 'Nora Ellis', customerPhone: '(555) 017-5540', serviceId: 'svc_l2', serviceName: 'Colour consultation', date: findDay(LUMEN_HOURS, 2, '11:00', 30, 1), time: '11:00', durationMin: 30, status: 'confirmed', channel: 'whatsapp', createdAt: at(-1, '15:25') }),
    mkAppt({ companyId: 'c_lumen', customerName: 'Talia Brooks', customerPhone: '(555) 017-6652', serviceId: 'svc_l1', serviceName: 'Haircut & finish', date: findDay(LUMEN_HOURS, 3, '14:00', 45, 1), time: '14:00', durationMin: 45, status: 'confirmed', channel: 'voice', createdAt: at(-2, '13:45') }),
    mkAppt({ companyId: 'c_lumen', customerName: 'Hannah Cole', customerPhone: '(555) 017-7781', serviceId: 'svc_l3', serviceName: 'Root touch-up', date: findDay(LUMEN_HOURS, -1, '15:00', 60, -1), time: '15:00', durationMin: 60, status: 'completed', channel: 'voice', createdAt: at(-5, '09:50') }),
    mkAppt({ companyId: 'c_lumen', customerName: 'Leah Vincent', customerPhone: '(555) 017-8104', serviceId: 'svc_l4', serviceName: 'Blow-dry', date: findDay(LUMEN_HOURS, -3, '11:30', 30, -1), time: '11:30', durationMin: 30, status: 'completed', channel: 'whatsapp', createdAt: at(-7, '18:05') }),

    // Cedar — today
    mkAppt({ companyId: 'c_cedar', customerName: 'Robert Hayes', customerPhone: '(555) 018-1120', serviceId: 'svc_c1', serviceName: 'Check-up & clean', date: day(0), time: '08:30', durationMin: 45, status: 'confirmed', channel: 'voice', conversationId: 'cnv_c_robert', createdAt: at(-3, '08:40') }),
    mkAppt({ companyId: 'c_cedar', customerName: 'Nina Patel', customerPhone: '(555) 018-2245', serviceId: 'svc_c2', serviceName: 'Emergency dental visit', date: day(0), time: '11:00', durationMin: 30, status: 'confirmed', channel: 'whatsapp', conversationId: 'cnv_c_nina', notes: 'Sensitivity in lower left molar.', createdAt: at(0, '08:05') }),
    mkAppt({ companyId: 'c_cedar', customerName: 'Samuel Reed', customerPhone: '(555) 018-3360', serviceId: 'svc_c3', serviceName: 'Whitening consultation', date: day(0), time: '14:30', durationMin: 20, status: 'confirmed', channel: 'voice', createdAt: at(-2, '15:15') }),
    mkAppt({ companyId: 'c_cedar', customerName: 'Aisha Bello', customerPhone: '(555) 018-4407', serviceId: 'svc_c1', serviceName: 'Check-up & clean', date: findDay(CEDAR_HOURS, 1, '09:00', 45, 1), time: '09:00', durationMin: 45, status: 'confirmed', channel: 'whatsapp', createdAt: at(-1, '12:30') }),
    mkAppt({ companyId: 'c_cedar', customerName: 'Peter Nowak', customerPhone: '(555) 018-5512', serviceId: 'svc_c2', serviceName: 'Emergency dental visit', date: findDay(CEDAR_HOURS, -1, '10:00', 30, -1), time: '10:00', durationMin: 30, status: 'completed', channel: 'voice', createdAt: at(-2, '08:30') }),
    mkAppt({ companyId: 'c_cedar', customerName: 'Lydia Grant', customerPhone: '(555) 018-6640', serviceId: 'svc_c1', serviceName: 'Check-up & clean', date: findDay(CEDAR_HOURS, 3, '11:30', 45, 1), time: '11:30', durationMin: 45, status: 'pending', channel: 'whatsapp', createdAt: at(-1, '17:00') }),
  ]

  type ConvSeed = {
    id: string
    companyId: string
    channel: 'voice' | 'whatsapp'
    customerName: string
    customerPhone: string
    status: Conversation['status']
    unread: boolean
    handoff: boolean
    appointmentId: string | null
    startedAt: string
    lines: [MessageRole, number, string][]
  }

  const convSeeds: ConvSeed[] = [
    {
      id: 'cnv_n_maya',
      companyId: 'c_northside',
      channel: 'whatsapp',
      customerName: 'Maya Rodriguez',
      customerPhone: '(555) 016-1204',
      status: 'open',
      unread: false,
      handoff: false,
      appointmentId: appointments[0].id,
      startedAt: at(-3, '09:08'),
      lines: [
        ['customer', 0, 'Hi, can I book a follow-up about my blood test results?'],
        ['voicy', 1, 'Of course, Maya. I have a 15-minute follow-up on Thursday at 9:00 AM with Dr. Mensah. Shall I book that?'],
        ['customer', 2, 'Yes please, that works.'],
        ['voicy', 3, 'You are booked for Thursday at 9:00 AM. Please bring a photo ID.'],
        ['system', 4, 'Appointment confirmed and added to the Northside calendar.'],
      ],
    },
    {
      id: 'cnv_n_daniel',
      companyId: 'c_northside',
      channel: 'voice',
      customerName: 'Daniel Whitfield',
      customerPhone: '(555) 016-3318',
      status: 'open',
      unread: false,
      handoff: false,
      appointmentId: appointments[1].id,
      startedAt: at(-4, '14:01'),
      lines: [
        ['voicy', 0, 'Northside Family Clinic, this is Voicy. How can I help you today?'],
        ['customer', 1, 'Hi, I just moved to the area. Can I register as a new patient?'],
        ['voicy', 2, 'Welcome. A new patient consultation takes 30 minutes and is $95. I can offer 10:30 AM on Friday with Dr. Mensah.'],
        ['customer', 3, 'Friday at 10:30 is good. The name is Daniel Whitfield.'],
        ['voicy', 4, 'You are confirmed for a new patient consultation on Friday at 10:30 AM. Please arrive ten minutes early.'],
        ['system', 5, 'Appointment confirmed and added to the Northside calendar.'],
      ],
    },
    {
      id: 'cnv_n_priya',
      companyId: 'c_northside',
      channel: 'whatsapp',
      customerName: 'Priya Shah',
      customerPhone: '(555) 016-4471',
      status: 'open',
      unread: true,
      handoff: false,
      appointmentId: appointments[2].id,
      startedAt: at(0, '09:32'),
      lines: [
        ['customer', 0, 'Hello! I am travelling to India in three weeks. Do you have a vaccination appointment today?'],
        ['voicy', 1, 'Hi Priya. We have a vaccination appointment today at 1:00 PM with our practice nurse. Would you like it?'],
        ['customer', 2, 'Yes please. I think I need typhoid and hepatitis A.'],
        ['voicy', 3, 'I have requested 1:00 PM for you. The nurse will confirm which vaccines you need when you arrive.'],
        ['system', 4, 'Request sent to the front desk for confirmation.'],
      ],
    },
    {
      id: 'cnv_n_martin',
      companyId: 'c_northside',
      channel: 'voice',
      customerName: 'Martin Cole',
      customerPhone: '(555) 016-7734',
      status: 'handed_off',
      unread: true,
      handoff: true,
      appointmentId: null,
      startedAt: at(0, '10:03'),
      lines: [
        ['voicy', 0, 'Northside Family Clinic, this is Voicy. How can I help you today?'],
        ['customer', 1, 'I have a rash on my arm that is spreading quickly. Should I come in?'],
        ['voicy', 2, 'I am not able to give medical advice, so I am transferring you to a member of the clinical team now.'],
        ['system', 3, 'Handed off to the front desk: caller describing a spreading rash.'],
      ],
    },
    {
      id: 'cnv_l_chloe',
      companyId: 'c_lumen',
      channel: 'whatsapp',
      customerName: 'Chloe Martin',
      customerPhone: '(555) 017-2231',
      status: 'open',
      unread: false,
      handoff: false,
      appointmentId: appointments[8].id,
      startedAt: at(-2, '17:04'),
      lines: [
        ['customer', 0, 'Hi! Do you have a haircut and finish tomorrow?'],
        ['voicy', 1, 'Hi Chloe. Yes, 10:00 AM with Sofia is open for a haircut and finish, 45 minutes, $70. Should I book it?'],
        ['customer', 2, 'Perfect, book it please.'],
        ['voicy', 3, 'You are booked for a haircut and finish tomorrow at 10:00 AM.'],
        ['system', 4, 'Appointment confirmed and added to the Lumen calendar.'],
      ],
    },
    {
      id: 'cnv_l_isabelle',
      companyId: 'c_lumen',
      channel: 'voice',
      customerName: 'Isabelle Laurent',
      customerPhone: '(555) 017-3890',
      status: 'open',
      unread: false,
      handoff: false,
      appointmentId: appointments[9].id,
      startedAt: at(-1, '09:58'),
      lines: [
        ['voicy', 0, 'Lumen Hair Studio, this is Voicy. Booking a visit?'],
        ['customer', 1, 'Oui, I need a root touch-up this week. I am already a client.'],
        ['voicy', 2, 'I have a root touch-up available tomorrow at 12:30 PM, about an hour with Sofia. Shall I reserve it?'],
        ['customer', 3, 'Yes, 12:30 works for me.'],
        ['voicy', 4, 'Reserved for tomorrow at 12:30 PM. See you then, Isabelle.'],
        ['system', 5, 'Appointment confirmed and added to the Lumen calendar.'],
      ],
    },
    {
      id: 'cnv_l_grace',
      companyId: 'c_lumen',
      channel: 'whatsapp',
      customerName: 'Grace Liu',
      customerPhone: '(555) 017-4412',
      status: 'open',
      unread: true,
      handoff: false,
      appointmentId: appointments[10].id,
      startedAt: at(0, '09:10'),
      lines: [
        ['customer', 0, 'Hi, I have a blow-dry at 4pm today. Could I move it to 5pm instead?'],
        ['voicy', 1, 'Hi Grace. I have noted a request to move your blow-dry to 5:00 PM today. Changing an existing appointment is best confirmed by the studio team, so I have flagged it for them.'],
        ['customer', 2, 'Thank you!'],
        ['system', 3, 'Reschedule request flagged for the Lumen team.'],
      ],
    },
    {
      id: 'cnv_c_robert',
      companyId: 'c_cedar',
      channel: 'voice',
      customerName: 'Robert Hayes',
      customerPhone: '(555) 018-1120',
      status: 'open',
      unread: false,
      handoff: false,
      appointmentId: appointments[15].id,
      startedAt: at(-3, '08:35'),
      lines: [
        ['voicy', 0, 'Cedar Dental Care, this is Voicy. How can I help today?'],
        ['customer', 1, 'I would like to book my six-month check-up and clean.'],
        ['voicy', 2, 'A check-up and clean takes 45 minutes and is $120. I have 8:30 AM tomorrow with our hygienist. Does that suit you?'],
        ['customer', 3, 'Yes, that is fine. Robert Hayes.'],
        ['voicy', 4, 'Confirmed for 8:30 AM tomorrow. Please bring your insurance card.'],
        ['system', 5, 'Appointment confirmed and added to the Cedar calendar.'],
      ],
    },
    {
      id: 'cnv_c_nina',
      companyId: 'c_cedar',
      channel: 'whatsapp',
      customerName: 'Nina Patel',
      customerPhone: '(555) 018-2245',
      status: 'open',
      unread: true,
      handoff: false,
      appointmentId: appointments[16].id,
      startedAt: at(0, '08:00'),
      lines: [
        ['customer', 0, 'Good morning. My lower left molar is very sensitive to cold. Can I be seen today?'],
        ['voicy', 1, 'Hi Nina. I can offer an emergency dental visit today at 11:00 AM for 30 minutes, $85. Would you like that slot?'],
        ['customer', 2, 'Yes please, 11am is good.'],
        ['voicy', 3, 'You are booked for 11:00 AM today. If the pain gets worse before then, reply here and I will flag it for the clinical team.'],
        ['system', 4, 'Appointment confirmed and added to the Cedar calendar.'],
      ],
    },
  ]

  const conversations: Conversation[] = []
  const messages: Message[] = []
  let msgSeq = 0
  for (const seed of convSeeds) {
    const last = seed.lines[seed.lines.length - 1]
    conversations.push({
      id: seed.id,
      companyId: seed.companyId,
      channel: seed.channel,
      customerName: seed.customerName,
      customerPhone: seed.customerPhone,
      status: seed.status,
      unread: seed.unread,
      handoff: seed.handoff,
      appointmentId: seed.appointmentId,
      startedAt: seed.startedAt,
      lastMessageAt: minutesAfter(seed.startedAt, last[1]),
      simulated: true,
      demoSessionId: null,
      source: 'seed',
    })
    for (const [role, offset, text] of seed.lines) {
      msgSeq += 1
      messages.push({
        id: `msg_${msgSeq}`,
        conversationId: seed.id,
        role,
        text,
        at: minutesAfter(seed.startedAt, offset),
      })
    }
  }

  const activity: Activity[] = [
    { id: 'act_1', companyId: 'c_northside', kind: 'handoff', text: 'Voicy handed a call from Martin Cole to the Northside front desk.', at: at(0, '10:03') },
    { id: 'act_2', companyId: 'c_cedar', kind: 'booking', text: 'Nina Patel booked an Emergency dental visit for today at 11:00 AM.', at: at(0, '08:04') },
    { id: 'act_3', companyId: 'c_northside', kind: 'booking', text: 'Priya Shah requested a Vaccination appointment for today at 1:00 PM.', at: at(0, '09:38') },
    { id: 'act_4', companyId: 'c_lumen', kind: 'handoff', text: 'Voicy flagged a reschedule request from Grace Liu.', at: at(0, '09:12') },
    { id: 'act_5', companyId: 'c_cedar', kind: 'agent', text: 'Devon Clarke saved a draft for Cedar Dental Desk.', at: at(0, '08:20') },
    { id: 'act_6', companyId: 'c_northside', kind: 'booking', text: 'Daniel Whitfield booked a New patient consultation.', at: at(-4, '14:05') },
    { id: 'act_7', companyId: 'c_lumen', kind: 'booking', text: 'Chloe Martin booked a Haircut & finish.', at: at(-2, '17:10') },
    { id: 'act_8', companyId: 'c_northside', kind: 'agent', text: 'Northside Reception version 2 was published.', at: at(-2, '16:05') },
    { id: 'act_9', companyId: 'c_lumen', kind: 'channel', text: 'WhatsApp channel tested for Lumen Hair Studio.', at: at(-3, '15:40') },
    { id: 'act_10', companyId: 'c_cedar', kind: 'company', text: 'Cedar Dental Care was added to the platform.', at: '2025-07-19T09:00:00.000Z' },
    { id: 'act_11', companyId: null, kind: 'user', text: 'Jonah Price was deactivated by Lena Voss.', at: '2025-11-19T10:20:00.000Z' },
    { id: 'act_12', companyId: 'c_lumen', kind: 'knowledge', text: 'Lumen Hair Studio knowledge base was updated.', at: at(-7, '15:10') },
  ]

  return {
    version: 1,
    companies,
    users,
    services,
    agents,
    knowledge,
    channels,
    appointments,
    conversations,
    messages,
    activity,
    platformSettings: {
      name: 'Voicy',
      supportEmail: 'support@voicy.example',
      defaultBookingDurationMin: 30,
      defaultCapacityPerSlot: 2,
      allowCustomerSignup: true,
      timezone: 'America/New_York',
      maintenanceNotice: '',
    },
    demo: {
      sessionId: `demo_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
      createdAt: nowIso,
    },
    session: null,
  }
}
