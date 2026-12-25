export type Role = 'platform-admin' | 'admin' | 'customer'

export type CompanyKind = 'clinic' | 'salon'

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export type DayHours = { open: string; close: string } | null

export type CompanyHours = Record<Weekday, DayHours>

export type CompanyDisplay = {
  greeting: string
  bookingNotice: string
  notifyEmail: string
  timezone: string
}

export type Company = {
  id: string
  name: string
  kind: CompanyKind
  tagline: string
  address: string
  phone: string
  whatsapp: string
  email: string
  active: boolean
  createdAt: string
  hours: CompanyHours
  display: CompanyDisplay
}

export type UserPreferences = {
  bookingAlerts: boolean
  handoffAlerts: boolean
  dailyDigest: boolean
}

export type User = {
  id: string
  name: string
  email: string
  /** Demo-only credential. A real backend stores a password hash, never plain text. */
  password: string
  role: Role
  companyId: string | null
  phone: string
  active: boolean
  createdAt: string
  lastLoginAt: string | null
  preferences: UserPreferences
}

export type ServiceItem = {
  id: string
  companyId: string
  name: string
  durationMin: number
  price: number
  description: string
}

export type AgentHandoff = {
  enabled: boolean
  trigger: string
  transferTo: string
}

export type AgentConfig = {
  name: string
  greeting: string
  instructions: string
  services: string[]
  hours: CompanyHours
  bookingDurationMin: number
  capacityPerSlot: number
  languages: string[]
  handoff: AgentHandoff
}

export type AgentVersion = {
  version: number
  savedAt: string
  note: string
  snapshot: AgentConfig
}

export type Agent = {
  id: string
  companyId: string
  /** `draft` means unpublished edits are waiting. `published` matches the latest version. */
  status: 'draft' | 'published'
  publishedVersion: number | null
  config: AgentConfig
  versions: AgentVersion[]
  updatedAt: string
}

export type Faq = { id: string; question: string; answer: string }

export type Knowledge = {
  companyId: string
  faqs: Faq[]
  serviceInfo: string
  policies: string
  instructions: string
  updatedAt: string
}

export type ChannelType = 'voice' | 'whatsapp'

export type Channel = {
  id: string
  companyId: string
  type: ChannelType
  status: 'active' | 'paused'
  /** Every connection in this prototype is simulated. */
  simulated: boolean
  identifier: string
  updatedAt: string
}

export type AppointmentStatus = 'confirmed' | 'pending' | 'cancelled' | 'completed'

export type AppointmentChannel = 'voice' | 'whatsapp' | 'phone' | 'in-person'

export type Appointment = {
  id: string
  reference: string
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
  source: 'demo' | 'staff' | 'seed'
  conversationId: string | null
  notes: string
  createdAt: string
  updatedAt: string
}

export type MessageRole = 'customer' | 'voicy' | 'staff' | 'system'

export type Message = {
  id: string
  conversationId: string
  role: MessageRole
  text: string
  at: string
}

export type Conversation = {
  id: string
  companyId: string
  channel: 'voice' | 'whatsapp'
  customerName: string
  customerPhone: string
  status: 'open' | 'handed_off' | 'resolved'
  unread: boolean
  handoff: boolean
  appointmentId: string | null
  startedAt: string
  lastMessageAt: string
  simulated: boolean
  demoSessionId: string | null
  source: 'demo' | 'seed'
}

export type ActivityKind =
  | 'booking'
  | 'reschedule'
  | 'cancellation'
  | 'handoff'
  | 'company'
  | 'user'
  | 'agent'
  | 'knowledge'
  | 'channel'
  | 'inbox'
  | 'settings'

export type Activity = {
  id: string
  companyId: string | null
  kind: ActivityKind
  text: string
  at: string
}

export type PlatformSettings = {
  name: string
  supportEmail: string
  defaultBookingDurationMin: number
  defaultCapacityPerSlot: number
  allowCustomerSignup: boolean
  timezone: string
  maintenanceNotice: string
}

export type DemoState = {
  sessionId: string
  /** Session ids of earlier reset demos; records with these ids are removed. */
  createdAt: string
}

export type Database = {
  version: 1
  companies: Company[]
  users: User[]
  services: ServiceItem[]
  agents: Agent[]
  knowledge: Knowledge[]
  channels: Channel[]
  appointments: Appointment[]
  conversations: Conversation[]
  messages: Message[]
  activity: Activity[]
  platformSettings: PlatformSettings
  demo: DemoState
  session: { userId: string } | null
}

export type Result = { ok: true; id?: string } | { ok: false; error: string }

export const ROLE_LABEL: Record<Role, string> = {
  'platform-admin': 'Platform admin',
  admin: 'Company admin',
  customer: 'Customer',
}

export const ROLE_HOME: Record<Role, string> = {
  'platform-admin': '/platform',
  admin: '/app',
  customer: '/demo',
}

export const WEEKDAY_LABEL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  confirmed: 'Confirmed',
  pending: 'Pending',
  cancelled: 'Cancelled',
  completed: 'Completed',
}
