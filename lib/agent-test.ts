import { getSlots } from './availability'
import { addDays, dateKey, formatDateMedium, formatTime, todayKey } from './date'
import type { AgentConfig, Company, Database, Knowledge } from './types'
import { WEEKDAY_LABEL } from './types'

export type AgentTestResult = {
  reply: string
  trace: string[]
  handoff: boolean
}

const URGENT = ['chest pain', 'breathing', 'bleeding', 'emergency', 'severe', 'urgent', 'swelling', 'rash', 'broken tooth', 'pain']
const BOOKING = ['book', 'appointment', 'available', 'slot', 'tomorrow', 'today', 'schedule', 'visit', 'consult', 'come in', 'cabinet']
const HOURS = ['open', 'hours', 'closing', 'close', 'what time', 'saturday', 'sunday', 'weekend']

function includesAny(text: string, words: string[]) {
  return words.some((word) => text.includes(word))
}

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

function hoursSummary(config: AgentConfig): string {
  const open = DAY_ORDER.filter((day) => config.hours[day]).map((day) => {
    const hours = config.hours[day]
    return `${WEEKDAY_LABEL[day]} ${formatTime(hours!.open)} to ${formatTime(hours!.close)}`
  })
  const closed = DAY_ORDER.filter((day) => !config.hours[day]).map((day) => WEEKDAY_LABEL[day])
  const openText = open.length ? `We are open ${open.join('; ')}.` : 'We are closed at the moment.'
  return closed.length ? `${openText} Closed ${closed.join(', ')}.` : openText
}

export function simulateAgentReply(
  config: AgentConfig,
  company: Company,
  knowledge: Knowledge | undefined,
  db: Database,
  message: string,
): AgentTestResult {
  const text = ` ${message.toLowerCase()} `
  const services = db.services.filter((s) => s.companyId === company.id && config.services.includes(s.name))

  if (includesAny(text, URGENT)) {
    if (config.handoff.enabled) {
      return {
        reply:
          'I am not able to give advice on that here, so I am transferring you to a member of our team now. If this is an emergency, please call your local emergency number.',
        handoff: true,
        trace: [
          'Intent: Urgent request',
          'Handoff: triggered',
          `Transfer to: ${config.handoff.transferTo || 'the team line'}`,
          'Rule: Human handoff is enabled',
        ],
      }
    }
    return {
      reply:
        'Thank you for telling me. I have flagged this as urgent for our team, and someone will call you back as soon as possible.',
      handoff: false,
      trace: ['Intent: Urgent request', 'Handoff: disabled for this agent', 'Action: Urgent note added to the inbox'],
    }
  }

  if (includesAny(text, BOOKING) || services.some((s) => text.includes(s.name.toLowerCase()))) {
    const matched = services.find((s) => text.includes(s.name.toLowerCase())) ?? services[0]
    if (!matched) {
      return {
        reply: 'I do not have any services set up to book yet. I can pass your request to the team instead.',
        handoff: false,
        trace: ['Intent: Booking', 'No enabled services', 'Action: nothing offered'],
      }
    }

    let offered: { date: string; time: string } | null = null
    let checkedDays = 0
    for (let offset = 0; offset < 10 && !offered; offset++) {
      const date = dateKey(addDays(new Date(), offset))
      checkedDays += 1
      const day = getSlots(company, date, matched.durationMin, config.capacityPerSlot, db.appointments)
      const slot = day.slots.find((s) => s.available)
      if (slot) offered = { date, time: slot.time }
    }

    if (!offered) {
      return {
        reply: `I do not have an open slot for a ${matched.name} in the next ten days. I can ask our team to call you with the next option.`,
        handoff: config.handoff.enabled,
        trace: [
          'Intent: Booking',
          `Service: ${matched.name} (${matched.durationMin} min)`,
          `Availability: checked ${checkedDays} days, capacity ${config.capacityPerSlot} per slot`,
          'Result: no open slot found',
        ],
      }
    }

    return {
      reply: `For a ${matched.name} (${matched.durationMin} min, $${matched.price}), I can offer ${formatDateMedium(offered.date)} at ${formatTime(offered.time)}. Shall I book it for you?`,
      handoff: false,
      trace: [
        'Intent: Booking',
        `Service: ${matched.name} (${matched.durationMin} min)`,
        `First open slot: ${formatDateMedium(offered.date)} at ${formatTime(offered.time)}`,
        `Availability: checked ${checkedDays} day${checkedDays === 1 ? '' : 's'}, capacity ${config.capacityPerSlot} per slot`,
        'Handoff: not triggered',
      ],
    }
  }

  if (includesAny(text, HOURS)) {
    return {
      reply: `Here are our opening hours. ${hoursSummary(config)} Anything else I can help with?`,
      handoff: false,
      trace: ['Intent: Opening hours', `Source: ${config.name} business hours`],
    }
  }

  const faqs = knowledge?.faqs ?? []
  if (faqs.length) {
    const tokens = text.split(/[^a-z0-9]+/).filter((word) => word.length > 3)
    let best: { faq: (typeof faqs)[number]; score: number } | null = null
    for (const faq of faqs) {
      const haystack = `${faq.question} ${faq.answer}`.toLowerCase()
      const score = tokens.reduce((sum, token) => (haystack.includes(token) ? sum + 1 : sum), 0)
      if (score >= 2 && (!best || score > best.score)) best = { faq, score }
    }
    if (best) {
      return {
        reply: best.faq.answer,
        handoff: false,
        trace: ['Intent: Question', `Matched FAQ: ${best.faq.question}`, 'Source: Knowledge base'],
      }
    }
  }

  return {
    reply: `${config.greeting}${services.length ? ` I can help you book ${services.map((s) => s.name).join(', ')}.` : ''} What would you like to do?`,
    handoff: false,
    trace: ['Intent: General enquiry', `Source: ${config.name} greeting`, `Services offered: ${services.length}`],
  }
}

export const TEST_PROMPTS = {
  clinic: ['Do you have anything tomorrow morning?', 'Are you open on Saturdays?', 'I have severe chest pain', 'Do you accept new patients?'],
  salon: ['Could I book a root touch-up this week?', 'What are your opening hours?', 'I need to change my colour appointment', 'Is there parking nearby?'],
} as const

export function samplePromptFor(kind: Company['kind'], index = 0): string {
  const list = TEST_PROMPTS[kind]
  return list[index % list.length]
}

export function todayLabel() {
  return formatDateMedium(todayKey())
}
