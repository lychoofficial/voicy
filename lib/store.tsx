'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { validateSlot } from './availability'
import { formatDateMedium, formatTime } from './date'
import { createSeedDatabase, defaultHours } from './seed'
import type {
  Activity,
  ActivityKind,
  AgentConfig,
  Appointment,
  AppointmentChannel,
  AppointmentStatus,
  Channel,
  Company,
  CompanyDisplay,
  CompanyHours,
  CompanyKind,
  Conversation,
  Database,
  DayHours,
  Knowledge,
  MessageRole,
  PlatformSettings,
  Result,
  Role,
  User,
  UserPreferences,
} from './types'

const STORAGE_KEY = 'voicy.prototype.v1'

export type AuthResult = { ok: true; user: User } | { ok: false; error: string }

type ConversationDraft = {
  role: MessageRole
  text: string
  at?: string
}

type DemoBookingInput = {
  companyId: string
  customerName: string
  customerPhone: string
  serviceId: string
  date: string
  time: string
  notes?: string
  channel: 'voice' | 'whatsapp'
  transcript: ConversationDraft[]
}

type CreateAppointmentInput = {
  companyId: string
  customerName: string
  customerPhone: string
  serviceId: string
  date: string
  time: string
  notes?: string
  status?: Extract<AppointmentStatus, 'confirmed' | 'pending'>
}

type CreateCompanyInput = {
  name: string
  kind: CompanyKind
  tagline?: string
  address?: string
  phone?: string
  whatsapp?: string
  email?: string
}

type CreateAdminInput = {
  name: string
  email: string
  password: string
  companyId: string
  phone?: string
}

type StoreValue = {
  db: Database
  ready: boolean
  user: User | null
  login: (email: string, password: string) => AuthResult
  logout: () => void
  signup: (input: { name: string; email: string; password: string; phone?: string }) => AuthResult
  updateProfile: (input: { name: string; email: string; phone: string }) => Result
  updatePreferences: (prefs: Partial<UserPreferences>) => Result
  updateCompanyDisplay: (companyId: string, display: Partial<CompanyDisplay>) => Result
  updateCompanyHours: (companyId: string, hours: CompanyHours) => Result
  createCompany: (input: CreateCompanyInput) => Result
  updateCompany: (id: string, patch: Partial<Pick<Company, 'name' | 'kind' | 'tagline' | 'address' | 'phone' | 'whatsapp' | 'email'>>) => Result
  setCompanyActive: (id: string, active: boolean) => Result
  createAdmin: (input: CreateAdminInput) => Result
  updateUser: (id: string, patch: { name?: string; email?: string; phone?: string; companyId?: string | null; password?: string }) => Result
  setUserActive: (id: string, active: boolean) => Result
  updateAgentConfig: (agentId: string, config: AgentConfig) => Result
  publishAgent: (agentId: string, note: string) => Result
  discardAgentDraft: (agentId: string) => Result
  restoreAgentVersion: (agentId: string, version: number) => Result
  updateKnowledge: (companyId: string, patch: Partial<Omit<Knowledge, 'companyId' | 'updatedAt'>>) => Result
  updateChannel: (id: string, patch: Partial<Pick<Channel, 'status' | 'identifier'>>) => Result
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => Result
  createAppointment: (input: CreateAppointmentInput) => Result
  rescheduleAppointment: (id: string, date: string, time: string) => Result
  setAppointmentStatus: (id: string, status: AppointmentStatus) => Result
  sendStaffMessage: (conversationId: string, text: string) => Result
  setConversationUnread: (id: string, unread: boolean) => Result
  setConversationResolved: (id: string, resolved: boolean) => Result
  releaseHandoff: (id: string) => Result
  bookFromDemo: (input: DemoBookingInput) => Result
  resetDemo: () => void
}

const StoreContext = createContext<StoreValue | null>(null)

const uid = (prefix: string) => `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function loadDatabase(): Database | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Database
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.companies) || !Array.isArray(parsed.users)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

function log(draft: Database, companyId: string | null, kind: ActivityKind, text: string) {
  const entry: Activity = { id: uid('act'), companyId, kind, text, at: new Date().toISOString() }
  draft.activity = [entry, ...draft.activity].slice(0, 300)
}

function isPlatformAdmin(draft: Database) {
  const user = draft.session ? draft.users.find((u) => u.id === draft.session?.userId) : null
  return user?.role === 'platform-admin' && user.active ? user : null
}

function isCompanyAdmin(draft: Database, companyId: string) {
  const user = draft.session ? draft.users.find((u) => u.id === draft.session?.userId) : null
  if (!user || !user.active) return null
  if (user.role === 'platform-admin') return user
  if (user.role === 'admin' && user.companyId === companyId) return user
  return null
}

function companyChannelsActive(draft: Database, companyId: string, type: 'voice' | 'whatsapp') {
  return draft.channels.find((c) => c.companyId === companyId && c.type === type)?.status === 'active'
}

function nextReference(draft: Database): { id: string; reference: string } {
  const max = draft.appointments.reduce((acc, a) => {
    const n = Number(a.reference.replace(/[^0-9]/g, ''))
    return Number.isFinite(n) ? Math.max(acc, n) : acc
  }, 1200)
  const next = max + 1
  return { id: uid('apt'), reference: `VC-${next}` }
}

export function VoicyProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<Database | null>(null)
  const dbRef = useRef<Database | null>(null)
  const ready = db !== null

  useEffect(() => {
    const stored = loadDatabase()
    const initial = stored ?? createSeedDatabase()
    dbRef.current = initial
    setDb(initial)
    if (!stored) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial))
  }, [])

  useEffect(() => {
    if (!db) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
    } catch {
      // Storage can be full or blocked; the in-memory session still works.
    }
  }, [db])

  const commit = useCallback((mutate: (draft: Database) => Result): Result => {
    const current = dbRef.current
    if (!current) return { ok: false, error: 'Voicy is still loading. Please try again.' }
    const draft = structuredClone(current)
    const result = mutate(draft)
    if (result.ok) {
      dbRef.current = draft
      setDb(draft)
    }
    return result
  }, [])

  const value = useMemo<StoreValue>(() => {
    const current = db ?? createSeedDatabase()
    const currentUser = current.session ? current.users.find((u) => u.id === current.session?.userId) ?? null : null

    const login: StoreValue['login'] = (email, password) => {
      const draft = dbRef.current
      if (!draft) return { ok: false, error: 'Voicy is still loading. Please try again.' }
      const normalized = email.trim().toLowerCase()
      if (!normalized || !password) return { ok: false, error: 'Enter your email and password.' }
      const found = draft.users.find((u) => u.email.toLowerCase() === normalized)
      if (!found || found.password !== password) return { ok: false, error: 'That email and password do not match.' }
      if (!found.active) return { ok: false, error: 'This account has been deactivated. Contact your platform admin.' }
      if (found.role === 'admin') {
        const company = draft.companies.find((c) => c.id === found.companyId)
        if (!company || !company.active) {
          return { ok: false, error: 'Your company workspace is deactivated. Contact Voicy support.' }
        }
      }
      const result = commit((d) => {
        const target = d.users.find((u) => u.id === found.id)
        if (!target) return { ok: false, error: 'Account not found.' }
        target.lastLoginAt = new Date().toISOString()
        d.session = { userId: target.id }
        return { ok: true, id: target.id }
      })
      if (!result.ok) return result
      return { ok: true, user: structuredClone({ ...found, lastLoginAt: new Date().toISOString() }) }
    }

    const logout = () => {
      commit((d) => {
        d.session = null
        return { ok: true }
      })
    }

    const signup: StoreValue['signup'] = (input) => {
      const name = input.name.trim()
      const email = input.email.trim().toLowerCase()
      const draft = dbRef.current
      if (!draft) return { ok: false, error: 'Voicy is still loading. Please try again.' }
      if (!draft.platformSettings.allowCustomerSignup) {
        return { ok: false, error: 'Customer signup is paused right now. Please try again later.' }
      }
      if (name.length < 2) return { ok: false, error: 'Enter your full name.' }
      if (!EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid email address.' }
      if (draft.users.some((u) => u.email.toLowerCase() === email)) {
        return { ok: false, error: 'An account with that email already exists. Try signing in.' }
      }
      if (input.password.length < 8) return { ok: false, error: 'Use a password with at least 8 characters.' }

      const now = new Date().toISOString()
      const id = uid('u')
      const created: User = {
        id,
        name,
        email,
        password: input.password,
        role: 'customer',
        companyId: null,
        phone: input.phone?.trim() ?? '',
        active: true,
        createdAt: now,
        lastLoginAt: now,
        preferences: { bookingAlerts: true, handoffAlerts: false, dailyDigest: false },
      }
      const result = commit((d) => {
        d.users.push(created)
        d.session = { userId: id }
        log(d, null, 'user', `${name} created a customer account.`)
        return { ok: true, id }
      })
      return result.ok ? { ok: true, user: created } : result
    }

    const updateProfile: StoreValue['updateProfile'] = (input) => {
      const name = input.name.trim()
      const email = input.email.trim().toLowerCase()
      if (name.length < 2) return { ok: false, error: 'Enter your full name.' }
      if (!EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid email address.' }
      return commit((d) => {
        const me = d.session ? d.users.find((u) => u.id === d.session?.userId) : null
        if (!me) return { ok: false, error: 'You need to sign in again.' }
        if (d.users.some((u) => u.id !== me.id && u.email.toLowerCase() === email)) {
          return { ok: false, error: 'That email is already used by another account.' }
        }
        me.name = name
        me.email = email
        me.phone = input.phone.trim()
        return { ok: true, id: me.id }
      })
    }

    const updatePreferences: StoreValue['updatePreferences'] = (prefs) =>
      commit((d) => {
        const me = d.session ? d.users.find((u) => u.id === d.session?.userId) : null
        if (!me) return { ok: false, error: 'You need to sign in again.' }
        me.preferences = { ...me.preferences, ...prefs }
        return { ok: true }
      })

    const updateCompanyDisplay: StoreValue['updateCompanyDisplay'] = (companyId, display) =>
      commit((d) => {
        const actor = isCompanyAdmin(d, companyId)
        if (!actor) return { ok: false, error: 'You do not have access to this company.' }
        const company = d.companies.find((c) => c.id === companyId)
        if (!company) return { ok: false, error: 'Company not found.' }
        const next: CompanyDisplay = { ...company.display, ...display }
        if (next.notifyEmail && !EMAIL_RE.test(next.notifyEmail)) {
          return { ok: false, error: 'Enter a valid notification email.' }
        }
        if (next.greeting.trim().length > 220) return { ok: false, error: 'Keep the greeting under 220 characters.' }
        company.display = next
        log(d, companyId, 'settings', `${actor.name} updated display settings for ${company.name}.`)
        return { ok: true }
      })

    const updateCompanyHours: StoreValue['updateCompanyHours'] = (companyId, hours) =>
      commit((d) => {
        const actor = isCompanyAdmin(d, companyId)
        if (!actor) return { ok: false, error: 'You do not have access to this company.' }
        const company = d.companies.find((c) => c.id === companyId)
        if (!company) return { ok: false, error: 'Company not found.' }
        const invalid = Object.values(hours).some(
          (h: DayHours) => h && (h.open >= h.close || !/^\d{2}:\d{2}$/.test(h.open) || !/^\d{2}:\d{2}$/.test(h.close)),
        )
        if (invalid) return { ok: false, error: 'Closing time must be after opening time.' }
        const agent = d.agents.find((a) => a.companyId === companyId)
        const snapshot = JSON.stringify(company.hours)
        company.hours = structuredClone(hours)
        if (agent) {
          agent.config.hours = structuredClone(hours)
          agent.updatedAt = new Date().toISOString()
          if (JSON.stringify(agent.config) !== JSON.stringify(agent.versions.find((v) => v.version === agent.publishedVersion)?.snapshot)) {
            agent.status = 'draft'
          }
        }
        if (snapshot !== JSON.stringify(hours)) {
          log(d, companyId, 'settings', `${actor.name} updated business hours for ${company.name}.`)
        }
        return { ok: true }
      })

    const createCompany: StoreValue['createCompany'] = (input) => {
      const name = input.name.trim()
      if (name.length < 2) return { ok: false, error: 'Enter a company name.' }
      if (!dbRef.current) return { ok: false, error: 'Voicy is still loading. Please try again.' }
      if (dbRef.current.companies.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
        return { ok: false, error: 'A company with that name already exists.' }
      }
      const email = input.email?.trim() ?? ''
      if (email && !EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid company email.' }

      const id = uid('c')
      const now = new Date().toISOString()
      const hours = defaultHours()
      const kind: CompanyKind = input.kind
      const phone = input.phone?.trim() || '(555) 000-0000'
      const whatsapp = input.whatsapp?.trim() || phone
      const defaultServices =
        kind === 'salon'
          ? [
              { name: 'Appointment', durationMin: 45, price: 65, description: 'Standard salon appointment.' },
              { name: 'Consultation', durationMin: 30, price: 40, description: 'Short consultation before a service.' },
            ]
          : [
              { name: 'Consultation', durationMin: 30, price: 85, description: 'Standard consultation appointment.' },
              { name: 'Follow-up', durationMin: 15, price: 50, description: 'Short follow-up visit.' },
            ]

      const result = commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can create companies.' }
        const company: Company = {
          id,
          name,
          kind,
          tagline: input.tagline?.trim() ?? '',
          address: input.address?.trim() ?? '',
          phone,
          whatsapp,
          email,
          active: true,
          createdAt: now,
          hours: structuredClone(hours),
          display: {
            greeting: `${name}, this is Voicy. How can I help you today?`,
            bookingNotice: '',
            notifyEmail: email || `frontdesk@${name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example`,
            timezone: d.platformSettings.timezone,
          },
        }
        d.companies.push(company)

        const serviceNames = defaultServices.map((s) => s.name)
        for (const s of defaultServices) {
          d.services.push({
            id: uid('svc'),
            companyId: id,
            name: s.name,
            durationMin: s.durationMin,
            price: s.price,
            description: s.description,
          })
        }

        const config: AgentConfig = {
          name: `${name} Reception`,
          greeting: company.display.greeting,
          instructions: `You are the receptionist for ${name}. Help customers book, reschedule or cancel appointments, answer questions from the knowledge base, and hand anything urgent to a person. Confirm the name, service, date and time before booking.`,
          services: serviceNames,
          hours: structuredClone(hours),
          bookingDurationMin: d.platformSettings.defaultBookingDurationMin,
          capacityPerSlot: d.platformSettings.defaultCapacityPerSlot,
          languages: ['English'],
          handoff: { enabled: true, trigger: 'The customer asks for a person or describes an urgent issue.', transferTo: phone },
        }
        d.agents.push({
          id: uid('agt'),
          companyId: id,
          status: 'draft',
          publishedVersion: null,
          config,
          versions: [],
          updatedAt: now,
        })
        d.knowledge.push({
          companyId: id,
          updatedAt: now,
          instructions: `Answer as the front desk for ${name}. Keep replies short and confirm every booking before saving it.`,
          serviceInfo: 'Add the services you offer, how long they take and anything a customer should know before arriving.',
          policies: 'Add your cancellation, late arrival and payment policies here.',
          faqs: [],
        })
        d.channels.push(
          { id: uid('ch'), companyId: id, type: 'voice', status: 'active', simulated: true, identifier: phone, updatedAt: now },
          { id: uid('ch'), companyId: id, type: 'whatsapp', status: 'active', simulated: true, identifier: whatsapp, updatedAt: now },
        )
        log(d, id, 'company', `${actor.name} created ${name}.`)
        return { ok: true, id }
      })
      return result
    }

    const updateCompany: StoreValue['updateCompany'] = (id, patch) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can edit companies.' }
        const company = d.companies.find((c) => c.id === id)
        if (!company) return { ok: false, error: 'Company not found.' }
        if (patch.name !== undefined) {
          const name = patch.name.trim()
          if (name.length < 2) return { ok: false, error: 'Enter a company name.' }
          if (d.companies.some((c) => c.id !== id && c.name.toLowerCase() === name.toLowerCase())) {
            return { ok: false, error: 'A company with that name already exists.' }
          }
          company.name = name
        }
        if (patch.email !== undefined && patch.email && !EMAIL_RE.test(patch.email)) {
          return { ok: false, error: 'Enter a valid company email.' }
        }
        Object.assign(company, {
          ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
          ...(patch.tagline !== undefined ? { tagline: patch.tagline.trim() } : {}),
          ...(patch.address !== undefined ? { address: patch.address.trim() } : {}),
          ...(patch.phone !== undefined ? { phone: patch.phone.trim() } : {}),
          ...(patch.whatsapp !== undefined ? { whatsapp: patch.whatsapp.trim() } : {}),
          ...(patch.email !== undefined ? { email: patch.email.trim() } : {}),
        })
        log(d, id, 'company', `${actor.name} updated ${company.name}.`)
        return { ok: true, id }
      })

    const setCompanyActive: StoreValue['setCompanyActive'] = (id, active) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can change company status.' }
        const company = d.companies.find((c) => c.id === id)
        if (!company) return { ok: false, error: 'Company not found.' }
        if (company.active === active) return { ok: true, id }
        company.active = active
        log(d, id, 'company', `${actor.name} ${active ? 'reactivated' : 'deactivated'} ${company.name}.`)
        return { ok: true, id }
      })

    const createAdmin: StoreValue['createAdmin'] = (input) => {
      const name = input.name.trim()
      const email = input.email.trim().toLowerCase()
      if (name.length < 2) return { ok: false, error: 'Enter the admin’s full name.' }
      if (!EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid email address.' }
      if (input.password.length < 8) return { ok: false, error: 'Use a temporary password with at least 8 characters.' }
      if (!input.companyId) return { ok: false, error: 'Assign the admin to a company.' }

      const id = uid('u')
      const now = new Date().toISOString()
      const created: User = {
        id,
        name,
        email,
        password: input.password,
        role: 'admin',
        companyId: input.companyId,
        phone: input.phone?.trim() ?? '',
        active: true,
        createdAt: now,
        lastLoginAt: null,
        preferences: { bookingAlerts: true, handoffAlerts: true, dailyDigest: false },
      }
      const result = commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can create admins.' }
        if (d.users.some((u) => u.email.toLowerCase() === email)) {
          return { ok: false, error: 'An account with that email already exists.' }
        }
        const company = d.companies.find((c) => c.id === input.companyId)
        if (!company) return { ok: false, error: 'Choose a company for this admin.' }
        d.users.push(created)
        log(d, company.id, 'user', `${actor.name} created an admin account for ${name} at ${company.name}.`)
        return { ok: true, id }
      })
      return result
    }

    const updateUser: StoreValue['updateUser'] = (id, patch) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can edit users.' }
        const target = d.users.find((u) => u.id === id)
        if (!target) return { ok: false, error: 'User not found.' }
        if (target.role === 'platform-admin') return { ok: false, error: 'Platform admins are managed outside the prototype.' }
        if (patch.name !== undefined) {
          if (patch.name.trim().length < 2) return { ok: false, error: 'Enter the admin’s full name.' }
          target.name = patch.name.trim()
        }
        if (patch.email !== undefined) {
          const email = patch.email.trim().toLowerCase()
          if (!EMAIL_RE.test(email)) return { ok: false, error: 'Enter a valid email address.' }
          if (d.users.some((u) => u.id !== id && u.email.toLowerCase() === email)) {
            return { ok: false, error: 'An account with that email already exists.' }
          }
          target.email = email
        }
        if (patch.phone !== undefined) target.phone = patch.phone.trim()
        if (patch.password !== undefined && patch.password.length > 0) {
          if (patch.password.length < 8) return { ok: false, error: 'Use a password with at least 8 characters.' }
          target.password = patch.password
        }
        if (patch.companyId !== undefined) {
          if (target.role !== 'admin') return { ok: false, error: 'Only company admins can be assigned to a company.' }
          const company = d.companies.find((c) => c.id === patch.companyId)
          if (!company) return { ok: false, error: 'Choose a company for this admin.' }
          const previous = target.companyId
          target.companyId = company.id
          if (previous !== company.id) {
            log(d, company.id, 'user', `${actor.name} assigned ${target.name} to ${company.name}.`)
            return { ok: true, id }
          }
        }
        log(d, target.companyId, 'user', `${actor.name} updated ${target.name}’s account.`)
        return { ok: true, id }
      })

    const setUserActive: StoreValue['setUserActive'] = (id, active) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can change account status.' }
        const target = d.users.find((u) => u.id === id)
        if (!target) return { ok: false, error: 'User not found.' }
        if (target.role === 'platform-admin') return { ok: false, error: 'Platform admins cannot be deactivated here.' }
        if (target.id === actor.id) return { ok: false, error: 'You cannot deactivate your own account.' }
        if (target.active === active) return { ok: true, id }
        target.active = active
        log(d, target.companyId, 'user', `${actor.name} ${active ? 'reactivated' : 'deactivated'} ${target.name}.`)
        return { ok: true, id }
      })

    const updateAgentConfig: StoreValue['updateAgentConfig'] = (agentId, config) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can edit AI agents.' }
        const agent = d.agents.find((a) => a.id === agentId)
        if (!agent) return { ok: false, error: 'Agent not found.' }
        const company = d.companies.find((c) => c.id === agent.companyId)
        if (!company) return { ok: false, error: 'Company not found.' }
        if (config.name.trim().length < 2) return { ok: false, error: 'Give the agent a name.' }
        if (config.greeting.trim().length < 5) return { ok: false, error: 'Add a greeting of at least 5 characters.' }
        if (config.instructions.trim().length < 20) return { ok: false, error: 'Instructions need at least 20 characters.' }
        if (!Number.isFinite(config.bookingDurationMin) || config.bookingDurationMin < 10 || config.bookingDurationMin > 240) {
          return { ok: false, error: 'Booking duration must be between 10 and 240 minutes.' }
        }
        if (!Number.isFinite(config.capacityPerSlot) || config.capacityPerSlot < 1 || config.capacityPerSlot > 20) {
          return { ok: false, error: 'Capacity must be between 1 and 20 bookings per slot.' }
        }
        if (config.services.length === 0) return { ok: false, error: 'Select at least one service.' }
        if (config.languages.length === 0) return { ok: false, error: 'Select at least one language.' }
        for (const h of Object.values(config.hours) as DayHours[]) {
          if (h && (h.open >= h.close || !/^\d{2}:\d{2}$/.test(h.open) || !/^\d{2}:\d{2}$/.test(h.close))) {
            return { ok: false, error: 'Closing time must be after opening time.' }
          }
        }
        const published = agent.versions.find((v) => v.version === agent.publishedVersion)
        agent.config = structuredClone(config)
        agent.updatedAt = new Date().toISOString()
        agent.status = published && JSON.stringify(published.snapshot) === JSON.stringify(config) ? 'published' : 'draft'
        company.hours = structuredClone(config.hours)
        log(d, agent.companyId, 'agent', `${actor.name} saved changes to ${config.name}.`)
        return { ok: true, id: agent.id }
      })

    const publishAgent: StoreValue['publishAgent'] = (agentId, note) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can publish AI agents.' }
        const agent = d.agents.find((a) => a.id === agentId)
        if (!agent) return { ok: false, error: 'Agent not found.' }
        const nextVersion = agent.versions.reduce((max, v) => Math.max(max, v.version), 0) + 1
        agent.versions.push({
          version: nextVersion,
          savedAt: new Date().toISOString(),
          note: note.trim() || `Published version ${nextVersion}`,
          snapshot: structuredClone(agent.config),
        })
        agent.publishedVersion = nextVersion
        agent.status = 'published'
        agent.updatedAt = new Date().toISOString()
        log(d, agent.companyId, 'agent', `${actor.name} published ${agent.config.name} version ${nextVersion}.`)
        return { ok: true, id: agent.id }
      })

    const discardAgentDraft: StoreValue['discardAgentDraft'] = (agentId) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can edit AI agents.' }
        const agent = d.agents.find((a) => a.id === agentId)
        if (!agent) return { ok: false, error: 'Agent not found.' }
        const published = agent.versions.find((v) => v.version === agent.publishedVersion)
        if (!published) return { ok: false, error: 'There is no published version to restore yet.' }
        agent.config = structuredClone(published.snapshot)
        agent.status = 'published'
        agent.updatedAt = new Date().toISOString()
        const company = d.companies.find((c) => c.id === agent.companyId)
        if (company) company.hours = structuredClone(published.snapshot.hours)
        log(d, agent.companyId, 'agent', `${actor.name} discarded the draft for ${agent.config.name}.`)
        return { ok: true, id: agent.id }
      })

    const restoreAgentVersion: StoreValue['restoreAgentVersion'] = (agentId, version) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can restore versions.' }
        const agent = d.agents.find((a) => a.id === agentId)
        if (!agent) return { ok: false, error: 'Agent not found.' }
        const target = agent.versions.find((v) => v.version === version)
        if (!target) return { ok: false, error: 'Version not found.' }
        agent.config = structuredClone(target.snapshot)
        agent.updatedAt = new Date().toISOString()
        agent.status = agent.publishedVersion === version ? 'published' : 'draft'
        const company = d.companies.find((c) => c.id === agent.companyId)
        if (company) company.hours = structuredClone(target.snapshot.hours)
        log(d, agent.companyId, 'agent', `${actor.name} restored version ${version} of ${agent.config.name} to draft.`)
        return { ok: true, id: agent.id }
      })

    const updateKnowledge: StoreValue['updateKnowledge'] = (companyId, patch) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can edit knowledge.' }
        const entry = d.knowledge.find((k) => k.companyId === companyId)
        if (!entry) return { ok: false, error: 'Knowledge base not found.' }
        if (patch.faqs) {
          for (const f of patch.faqs) {
            if (!f.question.trim() || !f.answer.trim()) {
              return { ok: false, error: 'Every FAQ needs both a question and an answer.' }
            }
          }
        }
        Object.assign(entry, patch, { updatedAt: new Date().toISOString() })
        log(d, companyId, 'knowledge', `${actor.name} updated the knowledge base.`)
        return { ok: true, id: companyId }
      })

    const updateChannel: StoreValue['updateChannel'] = (id, patch) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can change channels.' }
        const channel = d.channels.find((c) => c.id === id)
        if (!channel) return { ok: false, error: 'Channel not found.' }
        if (patch.identifier !== undefined && patch.identifier.trim().length < 5) {
          return { ok: false, error: 'Enter a valid phone number or WhatsApp ID.' }
        }
        Object.assign(channel, {
          ...(patch.identifier !== undefined ? { identifier: patch.identifier.trim() } : {}),
          ...(patch.status !== undefined ? { status: patch.status } : {}),
          updatedAt: new Date().toISOString(),
        })
        const label = channel.type === 'voice' ? 'Voice' : 'WhatsApp'
        log(
          d,
          channel.companyId,
          'channel',
          `${actor.name} ${patch.status === 'paused' ? 'paused' : patch.status === 'active' ? 'resumed' : 'updated'} the ${label} channel.`,
        )
        return { ok: true, id: channel.id }
      })

    const updatePlatformSettings: StoreValue['updatePlatformSettings'] = (patch) =>
      commit((d) => {
        const actor = isPlatformAdmin(d)
        if (!actor) return { ok: false, error: 'Only platform admins can change platform settings.' }
        if (patch.supportEmail !== undefined && !EMAIL_RE.test(patch.supportEmail)) {
          return { ok: false, error: 'Enter a valid support email.' }
        }
        if (patch.name !== undefined && patch.name.trim().length < 2) {
          return { ok: false, error: 'Enter a platform name.' }
        }
        if (
          patch.defaultBookingDurationMin !== undefined &&
          (patch.defaultBookingDurationMin < 10 || patch.defaultBookingDurationMin > 240)
        ) {
          return { ok: false, error: 'Default duration must be between 10 and 240 minutes.' }
        }
        if (
          patch.defaultCapacityPerSlot !== undefined &&
          (patch.defaultCapacityPerSlot < 1 || patch.defaultCapacityPerSlot > 20)
        ) {
          return { ok: false, error: 'Default capacity must be between 1 and 20.' }
        }
        d.platformSettings = { ...d.platformSettings, ...patch }
        log(d, null, 'settings', `${actor.name} updated platform settings.`)
        return { ok: true }
      })

    const createAppointment: StoreValue['createAppointment'] = (input) => {
      const name = input.customerName.trim()
      if (name.length < 2) return { ok: false, error: 'Enter the customer’s name.' }
      return commit((d) => {
        const actor = isCompanyAdmin(d, input.companyId)
        if (!actor) return { ok: false, error: 'You cannot book for this company.' }
        const company = d.companies.find((c) => c.id === input.companyId)
        if (!company) return { ok: false, error: 'Company not found.' }
        if (!company.active) return { ok: false, error: 'This company is deactivated.' }
        const service = d.services.find((s) => s.id === input.serviceId && s.companyId === company.id)
        if (!service) return { ok: false, error: 'Choose a service.' }
        const agent = d.agents.find((a) => a.companyId === company.id)
        const capacity = agent?.config.capacityPerSlot ?? d.platformSettings.defaultCapacityPerSlot
        const check = validateSlot(company, input.date, input.time, service.durationMin, capacity, d.appointments)
        if (!check.ok) return check
        const now = new Date().toISOString()
        const { id, reference } = nextReference(d)
        const appointment: Appointment = {
          id,
          reference,
          companyId: company.id,
          customerName: name,
          customerPhone: input.customerPhone.trim(),
          serviceId: service.id,
          serviceName: service.name,
          date: input.date,
          time: input.time,
          durationMin: service.durationMin,
          status: input.status ?? 'confirmed',
          channel: 'in-person',
          source: 'staff',
          conversationId: null,
          notes: input.notes?.trim() ?? '',
          createdAt: now,
          updatedAt: now,
        }
        d.appointments.push(appointment)
        log(d, company.id, 'booking', `${name} was booked for ${service.name} on ${formatDateMedium(input.date)} at ${formatTime(input.time)}.`)
        return { ok: true, id }
      })
    }

    const rescheduleAppointment: StoreValue['rescheduleAppointment'] = (id, date, time) =>
      commit((d) => {
        const appointment = d.appointments.find((a) => a.id === id)
        if (!appointment) return { ok: false, error: 'Appointment not found.' }
        const actor = isCompanyAdmin(d, appointment.companyId)
        if (!actor) return { ok: false, error: 'You cannot change this appointment.' }
        if (appointment.status === 'cancelled' || appointment.status === 'completed') {
          return { ok: false, error: 'Only confirmed or pending appointments can be rescheduled.' }
        }
        const company = d.companies.find((c) => c.id === appointment.companyId)
        if (!company) return { ok: false, error: 'Company not found.' }
        const agent = d.agents.find((a) => a.companyId === company.id)
        const capacity = agent?.config.capacityPerSlot ?? d.platformSettings.defaultCapacityPerSlot
        const check = validateSlot(company, date, time, appointment.durationMin, capacity, d.appointments, appointment.id)
        if (!check.ok) return check
        if (appointment.date === date && appointment.time === time) {
          return { ok: false, error: 'Choose a different date or time.' }
        }
        appointment.date = date
        appointment.time = time
        appointment.updatedAt = new Date().toISOString()
        log(d, appointment.companyId, 'reschedule', `${appointment.customerName} was moved to ${formatDateMedium(date)} at ${formatTime(time)}.`)
        return { ok: true, id: appointment.id }
      })

    const setAppointmentStatus: StoreValue['setAppointmentStatus'] = (id, status) =>
      commit((d) => {
        const appointment = d.appointments.find((a) => a.id === id)
        if (!appointment) return { ok: false, error: 'Appointment not found.' }
        const actor = isCompanyAdmin(d, appointment.companyId)
        if (!actor) return { ok: false, error: 'You cannot change this appointment.' }
        if (appointment.status === status) return { ok: true, id }
        appointment.status = status
        appointment.updatedAt = new Date().toISOString()
        const kind: ActivityKind =
          status === 'cancelled' ? 'cancellation' : status === 'completed' ? 'booking' : 'booking'
        const verb =
          status === 'cancelled'
            ? 'cancelled'
            : status === 'completed'
              ? 'completed'
              : status === 'confirmed'
                ? 'confirmed'
                : 'set to pending'
        log(
          d,
          appointment.companyId,
          kind,
          `${appointment.customerName}’s ${appointment.serviceName} was ${verb} by ${actor.name}.`,
        )
        return { ok: true, id: appointment.id }
      })

    const sendStaffMessage: StoreValue['sendStaffMessage'] = (conversationId, text) => {
      const clean = text.trim()
      if (!clean) return { ok: false, error: 'Write a reply first.' }
      if (clean.length > 1200) return { ok: false, error: 'Keep replies under 1200 characters.' }
      return commit((d) => {
        const conversation = d.conversations.find((c) => c.id === conversationId)
        if (!conversation) return { ok: false, error: 'Conversation not found.' }
        const actor = isCompanyAdmin(d, conversation.companyId)
        if (!actor) return { ok: false, error: 'You cannot reply to this conversation.' }
        const now = new Date().toISOString()
        d.messages.push({
          id: uid('msg'),
          conversationId,
          role: 'staff',
          text: clean,
          at: now,
        })
        conversation.lastMessageAt = now
        conversation.unread = false
        if (conversation.status === 'resolved') conversation.status = 'open'
        return { ok: true, id: conversationId }
      })
    }

    const setConversationUnread: StoreValue['setConversationUnread'] = (id, unread) =>
      commit((d) => {
        const conversation = d.conversations.find((c) => c.id === id)
        if (!conversation) return { ok: false, error: 'Conversation not found.' }
        if (!isCompanyAdmin(d, conversation.companyId)) return { ok: false, error: 'You cannot change this conversation.' }
        conversation.unread = unread
        return { ok: true, id }
      })

    const setConversationResolved: StoreValue['setConversationResolved'] = (id, resolved) =>
      commit((d) => {
        const conversation = d.conversations.find((c) => c.id === id)
        if (!conversation) return { ok: false, error: 'Conversation not found.' }
        const actor = isCompanyAdmin(d, conversation.companyId)
        if (!actor) return { ok: false, error: 'You cannot change this conversation.' }
        conversation.status = resolved ? 'resolved' : 'open'
        conversation.unread = false
        if (resolved) conversation.handoff = false
        conversation.lastMessageAt = new Date().toISOString()
        d.messages.push({
          id: uid('msg'),
          conversationId: id,
          role: 'system',
          text: resolved ? `${actor.name} marked this conversation as resolved.` : `${actor.name} reopened this conversation.`,
          at: conversation.lastMessageAt,
        })
        log(
          d,
          conversation.companyId,
          'inbox',
          `${actor.name} ${resolved ? 'resolved' : 'reopened'} the conversation with ${conversation.customerName}.`,
        )
        return { ok: true, id }
      })

    const releaseHandoff: StoreValue['releaseHandoff'] = (id) =>
      commit((d) => {
        const conversation = d.conversations.find((c) => c.id === id)
        if (!conversation) return { ok: false, error: 'Conversation not found.' }
        const actor = isCompanyAdmin(d, conversation.companyId)
        if (!actor) return { ok: false, error: 'You cannot change this conversation.' }
        if (!conversation.handoff) return { ok: true, id }
        conversation.handoff = false
        if (conversation.status === 'handed_off') conversation.status = 'open'
        conversation.unread = false
        conversation.lastMessageAt = new Date().toISOString()
        d.messages.push({
          id: uid('msg'),
          conversationId: id,
          role: 'system',
          text: `${actor.name} returned this conversation to Voicy.`,
          at: conversation.lastMessageAt,
        })
        log(d, conversation.companyId, 'inbox', `${actor.name} returned ${conversation.customerName}’s conversation to Voicy.`)
        return { ok: true, id }
      })

    const bookFromDemo: StoreValue['bookFromDemo'] = (input) => {
      const name = input.customerName.trim()
      if (name.length < 2) return { ok: false, error: 'Tell Voicy your name to confirm the booking.' }
      return commit((d) => {
        const company = d.companies.find((c) => c.id === input.companyId)
        if (!company) return { ok: false, error: 'Choose a business first.' }
        if (!company.active) return { ok: false, error: 'This business is not accepting bookings right now.' }
        if (!companyChannelsActive(d, company.id, input.channel)) {
          return { ok: false, error: `The ${input.channel === 'voice' ? 'voice' : 'WhatsApp'} channel is paused for this business.` }
        }
        const sessionId = d.demo.sessionId
        if (d.conversations.some((c) => c.demoSessionId === sessionId && c.appointmentId)) {
          return { ok: false, error: 'You already confirmed a booking in this demo session. Reset the demo to try again.' }
        }
        const service = d.services.find((s) => s.id === input.serviceId && s.companyId === company.id)
        if (!service) return { ok: false, error: 'Choose a service.' }
        const agent = d.agents.find((a) => a.companyId === company.id)
        const liveConfig = agent?.versions.find((v) => v.version === agent.publishedVersion)?.snapshot
        if (agent && !liveConfig) return { ok: false, error: 'This agent has not been published yet.' }
        if (liveConfig?.services.length && !liveConfig.services.includes(service.name)) {
          return { ok: false, error: 'That service is not offered by the published agent.' }
        }
        const capacity = liveConfig?.capacityPerSlot ?? d.platformSettings.defaultCapacityPerSlot
        const check = validateSlot(company, input.date, input.time, service.durationMin, capacity, d.appointments)
        if (!check.ok) return check

        const now = new Date().toISOString()
        const { id: appointmentId, reference } = nextReference(d)
        const conversationId = uid('cnv')
        const transcript = input.transcript.length
          ? input.transcript
          : [{ role: 'voicy' as MessageRole, text: company.display.greeting }]

        const appointment: Appointment = {
          id: appointmentId,
          reference,
          companyId: company.id,
          customerName: name,
          customerPhone: input.customerPhone.trim() || 'Demo caller',
          serviceId: service.id,
          serviceName: service.name,
          date: input.date,
          time: input.time,
          durationMin: service.durationMin,
          status: 'confirmed',
          channel: input.channel,
          source: 'demo',
          conversationId,
          notes: input.notes?.trim() ?? '',
          createdAt: now,
          updatedAt: now,
        }
        d.appointments.push(appointment)

        const conversation: Conversation = {
          id: conversationId,
          companyId: company.id,
          channel: input.channel,
          customerName: name,
          customerPhone: appointment.customerPhone,
          status: 'open',
          unread: true,
          handoff: false,
          appointmentId,
          startedAt: transcript[0]?.at ?? now,
          lastMessageAt: now,
          simulated: true,
          demoSessionId: sessionId,
          source: 'demo',
        }
        d.conversations.push(conversation)
        transcript.forEach((line, index) => {
          d.messages.push({
            id: uid('msg'),
            conversationId,
            role: line.role,
            text: line.text,
            at: line.at ?? now,
          })
          if (index === transcript.length - 1) conversation.startedAt = line.at ?? conversation.startedAt
        })
        d.messages.push({
          id: uid('msg'),
          conversationId,
          role: 'system',
          text: `Appointment confirmed and added to the ${company.name} calendar. Reference ${reference}.`,
          at: now,
        })
        conversation.lastMessageAt = now
        log(
          d,
          company.id,
          'booking',
          `${name} booked ${service.name} for ${formatDateMedium(input.date)} at ${formatTime(input.time)} through the ${input.channel === 'voice' ? 'voice' : 'WhatsApp'} demo.`,
        )
        return { ok: true, id: appointmentId }
      })
    }

    const resetDemo = () => {
      commit((d) => {
        const sessionId = d.demo.sessionId
        const removedConversations = new Set(
          d.conversations.filter((c) => c.demoSessionId === sessionId && c.source === 'demo').map((c) => c.id),
        )
        d.conversations = d.conversations.filter((c) => !removedConversations.has(c.id))
        d.messages = d.messages.filter((m) => !removedConversations.has(m.conversationId))
        d.appointments = d.appointments.filter(
          (a) => !(a.source === 'demo' && a.conversationId && removedConversations.has(a.conversationId)),
        )
        d.demo = {
          sessionId: `demo_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`,
          createdAt: new Date().toISOString(),
        }
        return { ok: true }
      })
    }

    return {
      db: current,
      ready,
      user: currentUser,
      login,
      logout,
      signup,
      updateProfile,
      updatePreferences,
      updateCompanyDisplay,
      updateCompanyHours,
      createCompany,
      updateCompany,
      setCompanyActive,
      createAdmin,
      updateUser,
      setUserActive,
      updateAgentConfig,
      publishAgent,
      discardAgentDraft,
      restoreAgentVersion,
      updateKnowledge,
      updateChannel,
      updatePlatformSettings,
      createAppointment,
      rescheduleAppointment,
      setAppointmentStatus,
      sendStaffMessage,
      setConversationUnread,
      setConversationResolved,
      releaseHandoff,
      bookFromDemo,
      resetDemo,
    }
  }, [db, ready, commit])

  const currentUser = db?.session ? db.users.find((u) => u.id === db.session?.userId) ?? null : null

  return (
    <StoreContext.Provider
      value={
        db
          ? value
          : {
              ...value,
              user: null,
            }
      }
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useVoicy(): StoreValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useVoicy must be used inside VoicyProvider')
  return ctx
}

export function roleHome(role: Role): string {
  return role === 'platform-admin' ? '/platform' : role === 'admin' ? '/app' : '/demo'
}

export { uid }
export type { StoreValue, DemoBookingInput, CreateAppointmentInput, CreateCompanyInput, CreateAdminInput }
export type { CompanyHours, DayHours }
export type { AppointmentChannel }
