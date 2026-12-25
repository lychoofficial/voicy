import { todayKey } from './date'
import type {
  Agent,
  Appointment,
  Channel,
  Company,
  Conversation,
  Database,
  Knowledge,
  Message,
  ServiceItem,
  User,
} from './types'

export function companyById(db: Database, id: string | null | undefined): Company | undefined {
  return db.companies.find((c) => c.id === id)
}

export function companyName(db: Database, id: string | null | undefined): string {
  return companyById(db, id)?.name ?? 'Unassigned'
}

export function companyServices(db: Database, companyId: string): ServiceItem[] {
  return db.services.filter((s) => s.companyId === companyId)
}

export function agentOf(db: Database, companyId: string): Agent | undefined {
  return db.agents.find((a) => a.companyId === companyId)
}

export function knowledgeOf(db: Database, companyId: string): Knowledge | undefined {
  return db.knowledge.find((k) => k.companyId === companyId)
}

export function channelsOf(db: Database, companyId: string): Channel[] {
  return db.channels.filter((c) => c.companyId === companyId)
}

export function channelFor(db: Database, companyId: string, type: Channel['type']): Channel | undefined {
  return db.channels.find((c) => c.companyId === companyId && c.type === type)
}

export function adminsOf(db: Database, companyId: string): User[] {
  return db.users.filter((u) => u.role === 'admin' && u.companyId === companyId)
}

export function appointmentsOf(db: Database, companyId: string): Appointment[] {
  return db.appointments.filter((a) => a.companyId === companyId)
}

export function conversationsOf(db: Database, companyId: string): Conversation[] {
  return db.conversations.filter((c) => c.companyId === companyId)
}

export function messagesOf(db: Database, conversationId: string): Message[] {
  return db.messages.filter((m) => m.conversationId === conversationId).sort((a, b) => a.at.localeCompare(b.at))
}

export function activityOf(db: Database, companyId: string | null, limit = 8) {
  return db.activity
    .filter((a) => (companyId === null ? true : a.companyId === companyId))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit)
}

export function scheduleSort(a: Appointment, b: Appointment) {
  return `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)
}

export function todayAppointmentsOf(db: Database, companyId: string): Appointment[] {
  return appointmentsOf(db, companyId)
    .filter((a) => a.date === todayKey() && a.status !== 'cancelled')
    .sort(scheduleSort)
}

export function upcomingAppointmentsOf(db: Database, companyId: string): Appointment[] {
  const today = todayKey()
  return appointmentsOf(db, companyId)
    .filter((a) => a.date >= today && (a.status === 'confirmed' || a.status === 'pending'))
    .sort(scheduleSort)
}

export function openConversations(db: Database, companyId?: string): Conversation[] {
  return db.conversations
    .filter((c) => (companyId ? c.companyId === companyId : true))
    .filter((c) => c.status !== 'resolved')
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
}

export function unreadOf(db: Database, companyId: string): Conversation[] {
  return conversationsOf(db, companyId).filter((c) => c.unread && c.status !== 'resolved')
}

export function handoffsOf(db: Database, companyId?: string): Conversation[] {
  return db.conversations
    .filter((c) => (companyId ? c.companyId === companyId : true))
    .filter((c) => c.handoff && c.status !== 'resolved')
    .sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt))
}

export function pendingRequestsOf(db: Database, companyId: string) {
  const pendingAppointments = appointmentsOf(db, companyId).filter(
    (a) => a.status === 'pending' && a.date >= todayKey(),
  )
  const handoffs = handoffsOf(db, companyId)
  return { pendingAppointments, handoffs, total: pendingAppointments.length + handoffs.length }
}

export type CompanyStats = {
  admins: number
  activeAgents: number
  channels: number
  activeChannels: number
  appointments: number
  upcoming: number
  conversations: number
  openConversations: number
  unread: number
  handoffs: number
}

export function companyStats(db: Database, companyId: string): CompanyStats {
  const agent = agentOf(db, companyId)
  const channels = channelsOf(db, companyId)
  const appointments = appointmentsOf(db, companyId)
  const conversations = conversationsOf(db, companyId)
  const upcoming = appointments.filter(
    (a) => a.date >= todayKey() && (a.status === 'confirmed' || a.status === 'pending'),
  )
  return {
    admins: adminsOf(db, companyId).filter((u) => u.active).length,
    activeAgents: agent?.publishedVersion ? 1 : 0,
    channels: channels.length,
    activeChannels: channels.filter((c) => c.status === 'active').length,
    appointments: appointments.length,
    upcoming: upcoming.length,
    conversations: conversations.length,
    openConversations: conversations.filter((c) => c.status !== 'resolved').length,
    unread: unreadOf(db, companyId).length,
    handoffs: handoffsOf(db, companyId).length,
  }
}

export function platformStats(db: Database) {
  const activeCompanies = db.companies.filter((c) => c.active)
  const publishedAgents = db.agents.filter((a) => a.publishedVersion !== null)
  const activeConversations = db.conversations.filter((c) => c.status !== 'resolved')
  return {
    companies: db.companies.length,
    activeCompanies: activeCompanies.length,
    activeAgents: publishedAgents.length,
    draftAgents: db.agents.filter((a) => a.status === 'draft').length,
    conversations: db.conversations.length,
    openConversations: activeConversations.length,
    unread: db.conversations.filter((c) => c.unread && c.status !== 'resolved').length,
    handoffs: handoffsOf(db).length,
    appointments: db.appointments.length,
    todayAppointments: db.appointments.filter((a) => a.date === todayKey() && a.status !== 'cancelled').length,
    customers: db.users.filter((u) => u.role === 'customer' && u.active).length,
    admins: db.users.filter((u) => u.role === 'admin').length,
  }
}

export function publishedSnapshot(agent: Agent | undefined) {
  if (!agent || agent.publishedVersion === null) return undefined
  return agent.versions.find((v) => v.version === agent.publishedVersion)?.snapshot
}

export function agentHasUnpublishedChanges(agent: Agent | undefined): boolean {
  if (!agent) return false
  const published = publishedSnapshot(agent)
  if (!published) return true
  return JSON.stringify(published) !== JSON.stringify(agent.config)
}

export function lastMessagePreview(db: Database, conversation: Conversation): string {
  const messages = messagesOf(db, conversation.id)
  const last = messages[messages.length - 1]
  if (!last) return 'No messages yet'
  const prefix = last.role === 'staff' ? 'You: ' : last.role === 'voicy' ? 'Voicy: ' : ''
  return `${prefix}${last.text}`
}
