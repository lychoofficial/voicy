'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  ArrowLeft,
  BookOpenText,
  ChevronRight,
  Play,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { VoicyMark } from '@/components/voicy/brand'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import {
  ConfirmDialog,
  EmptyState,
  Field,
  InlineAlert,
  PageHeader,
  Pill,
  SectionCard,
  SimulatedPill,
} from '@/components/voicy/ui'
import { samplePromptFor, simulateAgentReply, TEST_PROMPTS, type AgentTestResult } from '@/lib/agent-test'
import { formatTimestamp, relativeTime } from '@/lib/date'
import {
  agentHasUnpublishedChanges,
  companyById,
  companyServices,
  knowledgeOf,
} from '@/lib/queries'
import { useVoicy } from '@/lib/store'
import {
  WEEKDAY_LABEL,
  type AgentConfig,
  type DayHours,
  type Weekday,
} from '@/lib/types'
import { cn } from '@/lib/utils'

const DAY_ORDER: Weekday[] = [1, 2, 3, 4, 5, 6, 0]
const LANGUAGE_OPTIONS = ['English', 'Spanish', 'Portuguese', 'French', 'Arabic', 'Mandarin']

type TestResult = AgentTestResult & { message: string }

export default function AgentStudioPage() {
  const params = useParams<{ id: string }>()
  const id = typeof params?.id === 'string' ? params.id : ''
  const { db, updateAgentConfig, publishAgent, discardAgentDraft, restoreAgentVersion } = useVoicy()
  const { setScopeId } = usePlatformScope()
  const router = useRouter()

  const agent = db.agents.find((a) => a.id === id)
  const company = agent ? companyById(db, agent.companyId) : undefined
  const services = company ? companyServices(db, company.id) : []
  const knowledge = company ? knowledgeOf(db, company.id) : undefined

  const [draft, setDraft] = useState<AgentConfig | null>(agent ? structuredClone(agent.config) : null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [publishOpen, setPublishOpen] = useState(false)
  const [publishNote, setPublishNote] = useState('')
  const [publishError, setPublishError] = useState<string | null>(null)
  const [discardOpen, setDiscardOpen] = useState(false)
  const [restoreVersion, setRestoreVersion] = useState<number | null>(null)
  const [testInput, setTestInput] = useState(company ? samplePromptFor(company.kind, 0) : '')
  const [testResult, setTestResult] = useState<TestResult | null>(null)

  useEffect(() => {
    if (!agent) return
    setDraft(structuredClone(agent.config))
    setSaveError(null)
  }, [agent?.id, agent?.updatedAt])

  useEffect(() => {
    if (!company) return
    setTestInput(samplePromptFor(company.kind, 0))
    setTestResult(null)
  }, [agent?.id, company?.id])

  const versions = useMemo(
    () => (agent ? [...agent.versions].sort((a, b) => b.version - a.version) : []),
    [agent],
  )

  if (!agent || !company || !draft) {
    return (
      <SectionCard>
        <EmptyState
          icon={Sparkles}
          title="Agent not found"
          description="This agent may have been removed, or the link is out of date."
          action={
            <Button render={<Link href="/platform/agents" />}>
              <ArrowLeft aria-hidden />
              All agents
            </Button>
          }
        />
      </SectionCard>
    )
  }

  const dirty = JSON.stringify(draft) !== JSON.stringify(agent.config)
  const hasUnpublished = agentHasUnpublishedChanges(agent)
  const isLive = agent.publishedVersion !== null
  const latestVersion = versions[0]?.version ?? 0
  const nextVersion = latestVersion + 1
  const publishedSnapshot = versions.find((version) => version.version === agent.publishedVersion)
  const canPublish = !dirty && hasUnpublished

  const setField = <K extends keyof AgentConfig>(key: K, value: AgentConfig[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev))
    setSaveError(null)
  }

  const toggleService = (name: string, checked: boolean) => {
    setField(
      'services',
      checked ? [...draft.services, name] : draft.services.filter((service) => service !== name),
    )
  }

  const toggleLanguage = (language: string, checked: boolean) => {
    setField(
      'languages',
      checked ? [...draft.languages, language] : draft.languages.filter((item) => item !== language),
    )
  }

  const setDay = (day: Weekday, value: DayHours) => {
    setField('hours', { ...draft.hours, [day]: value })
  }

  const handleSave = () => {
    const result = updateAgentConfig(agent.id, draft)
    if (!result.ok) {
      setSaveError(result.error)
      toast.error(result.error)
      return
    }
    setSaveError(null)
    toast.success('Draft saved')
  }

  const handlePublish = () => {
    setPublishError(null)
    const result = publishAgent(agent.id, publishNote)
    if (!result.ok) {
      setPublishError(result.error)
      return
    }
    toast.success(`${agent.config.name} version ${nextVersion} is live`)
    setPublishOpen(false)
    setPublishNote('')
  }

  const runTest = () => {
    const message = testInput.trim()
    if (!message) return
    const result = simulateAgentReply(draft, { ...company, hours: draft.hours }, knowledge, db, message)
    setTestResult({ ...result, message })
  }

  const goKnowledge = () => {
    setScopeId(company.id)
    router.push('/platform/knowledge')
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/platform/agents"
        className="inline-flex w-fit items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        All agents
      </Link>

      <PageHeader
        eyebrow={company.name}
        title={agent.config.name}
        description={`Configure how Voicy answers for ${company.name}. Saved edits become a draft; customers only see published versions.`}
        actions={
          <>
            {isLive && !hasUnpublished ? (
              <Pill tone="forest">Published v{agent.publishedVersion}</Pill>
            ) : isLive ? (
              <Pill tone="terracotta">Draft changes · live v{agent.publishedVersion}</Pill>
            ) : (
              <Pill tone="terracotta">Not published yet</Pill>
            )}
            <Button variant="outline" size="lg" render={<Link href={`/platform/companies/${company.id}`} />}>
              Company record
              <ChevronRight aria-hidden />
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="flex flex-col gap-5">
          <SectionCard title="Identity" description="The name your team sees and the first line customers get.">
            <div className="flex flex-col gap-4">
              <Field label="Agent name" htmlFor="agent-name" hint="Internal name for this agent.">
                <Input
                  id="agent-name"
                  value={draft.name}
                  onChange={(event) => setField('name', event.target.value)}
                  className="h-9 max-w-md bg-card"
                  autoComplete="off"
                />
              </Field>
              <Field label="Greeting" htmlFor="agent-greeting" hint="The first thing customers hear on a call or read on WhatsApp.">
                <Textarea
                  id="agent-greeting"
                  value={draft.greeting}
                  onChange={(event) => setField('greeting', event.target.value)}
                  rows={2}
                  maxLength={220}
                  className="bg-card"
                />
              </Field>
            </div>
          </SectionCard>

          <SectionCard
            title="Instructions"
            description="Tell Voicy what to do, what never to do, and how to confirm a booking."
          >
            <Field
              label="System instructions"
              htmlFor="agent-instructions"
              hint={`${draft.instructions.length} characters. Be specific about tone, booking confirmation and what Voicy must not answer.`}
            >
              <Textarea
                id="agent-instructions"
                value={draft.instructions}
                onChange={(event) => setField('instructions', event.target.value)}
                rows={7}
                className="min-h-40 bg-card leading-relaxed"
              />
            </Field>
          </SectionCard>

          <SectionCard
            title="Services"
            description="Services this agent may offer. Unchecked services stay on the record but Voicy will not book them."
          >
            {services.length === 0 ? (
              <p className="text-sm text-muted-foreground">This company has no services configured yet.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {services.map((service) => {
                  const checked = draft.services.includes(service.name)
                  return (
                    <label
                      key={service.id}
                      className={cn(
                        'flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors',
                        checked ? 'border-primary/30 bg-forest-soft/50' : 'border-line bg-background hover:bg-muted/60',
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) => toggleService(service.name, !!value)}
                        className="mt-0.5"
                      />
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{service.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {service.durationMin} min · ${service.price}
                        </span>
                        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                          {service.description}
                        </span>
                      </span>
                    </label>
                  )
                })}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Business hours"
            description="Also sets the company calendar. Voicy only offers slots inside these hours."
          >
            <ul className="divide-y divide-line">
              {DAY_ORDER.map((day) => {
                const value = draft.hours[day]
                return (
                  <li
                    key={day}
                    className="flex flex-col gap-2 py-2.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                      <Checkbox
                        checked={value !== null}
                        onCheckedChange={(checked) =>
                          setDay(day, checked ? { open: '09:00', close: '17:00' } : null)
                        }
                      />
                      {WEEKDAY_LABEL[day]}
                    </label>
                    {value ? (
                      <div className="flex items-center gap-2 pl-6 sm:pl-0">
                        <Input
                          type="time"
                          value={value.open}
                          onChange={(event) =>
                            setDay(day, { open: event.target.value || '09:00', close: value.close })
                          }
                          aria-label={`${WEEKDAY_LABEL[day]} opening time`}
                          className="h-8 w-36 bg-card"
                        />
                        <span className="text-xs text-muted-foreground">to</span>
                        <Input
                          type="time"
                          value={value.close}
                          onChange={(event) =>
                            setDay(day, { open: value.open, close: event.target.value || '17:00' })
                          }
                          aria-label={`${WEEKDAY_LABEL[day]} closing time`}
                          className="h-8 w-36 bg-card"
                        />
                      </div>
                    ) : (
                      <span className="pl-6 text-xs text-muted-foreground sm:pl-0">Closed</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </SectionCard>

          <SectionCard
            title="Booking rules & languages"
            description="Applied whenever Voicy offers a slot or validates a booking."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Booking duration (minutes)"
                htmlFor="agent-duration"
                hint="Used for test availability and default booking length."
              >
                <Input
                  id="agent-duration"
                  type="number"
                  min={10}
                  max={240}
                  step={5}
                  value={draft.bookingDurationMin}
                  onChange={(event) => setField('bookingDurationMin', Number(event.target.value))}
                  className="h-9 bg-card"
                />
              </Field>
              <Field
                label="Capacity per slot"
                htmlFor="agent-capacity"
                hint="How many overlapping bookings a time slot can hold. 1 means no overlap."
              >
                <Input
                  id="agent-capacity"
                  type="number"
                  min={1}
                  max={20}
                  value={draft.capacityPerSlot}
                  onChange={(event) => setField('capacityPerSlot', Number(event.target.value))}
                  className="h-9 bg-card"
                />
              </Field>
            </div>

            <div className="mt-5 border-t border-line pt-4">
              <p className="text-xs font-medium">Languages</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Voicy greets and answers in these languages. Select at least one.
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {LANGUAGE_OPTIONS.map((language) => {
                  const checked = draft.languages.includes(language)
                  return (
                    <label
                      key={language}
                      className={cn(
                        'flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                        checked
                          ? 'border-primary/30 bg-forest-soft text-primary'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground',
                      )}
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={(value) => toggleLanguage(language, !!value)}
                        className="size-3.5"
                      />
                      {language}
                    </label>
                  )
                })}
              </div>
            </div>
          </SectionCard>

          <SectionCard
            title="Human handoff"
            description="What happens when a customer needs a person instead of Voicy."
          >
            <div className="flex items-start justify-between gap-4 rounded-lg border border-line bg-background px-3 py-2.5">
              <div>
                <p className="text-sm font-medium">Hand off to a person</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  When triggered, Voicy says it is transferring, pauses for the thread, and flags the conversation in
                  the company inbox.
                </p>
              </div>
              <Switch
                checked={draft.handoff.enabled}
                onCheckedChange={(checked) => setField('handoff', { ...draft.handoff, enabled: !!checked })}
                aria-label="Hand off to a person"
              />
            </div>
            <div className={cn('mt-4 grid gap-4', !draft.handoff.enabled && 'opacity-55')}>
              <Field label="Transfer line" htmlFor="agent-transfer" hint="Where calls are sent when handoff triggers.">
                <Input
                  id="agent-transfer"
                  value={draft.handoff.transferTo}
                  disabled={!draft.handoff.enabled}
                  onChange={(event) => setField('handoff', { ...draft.handoff, transferTo: event.target.value })}
                  placeholder="(555) 014-0000"
                  className="h-9 max-w-sm bg-card"
                />
              </Field>
              <Field
                label="When to hand off"
                htmlFor="agent-trigger"
                hint="Describe the situations that need a person, in plain language."
              >
                <Textarea
                  id="agent-trigger"
                  value={draft.handoff.trigger}
                  disabled={!draft.handoff.enabled}
                  onChange={(event) => setField('handoff', { ...draft.handoff, trigger: event.target.value })}
                  rows={3}
                  className="bg-card"
                />
              </Field>
            </div>
          </SectionCard>

          {saveError && <InlineAlert tone="terracotta">{saveError}</InlineAlert>}

          <div className="flex flex-col-reverse gap-3 rounded-xl border border-border bg-card p-4 shadow-[0_1px_2px_rgba(36,38,34,0.04)] sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              {dirty ? 'You have unsaved edits in this form.' : 'This form matches the saved draft.'}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                disabled={!dirty}
                onClick={() => {
                  setDraft(structuredClone(agent.config))
                  setSaveError(null)
                }}
              >
                Reset form
              </Button>
              <Button disabled={!dirty} onClick={handleSave}>
                <Save aria-hidden />
                Save draft
              </Button>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:sticky lg:top-6">
          <SectionCard
            title="Publishing"
            description="Drafts stay private. Publishing makes this version live for customers."
          >
            <div className="flex items-center justify-between gap-2">
              {isLive && !hasUnpublished ? (
                <Pill tone="forest">Published v{agent.publishedVersion}</Pill>
              ) : isLive ? (
                <Pill tone="terracotta">Unpublished draft</Pill>
              ) : (
                <Pill tone="terracotta">Not published yet</Pill>
              )}
              <span className="text-[11px] text-muted-foreground">{relativeTime(agent.updatedAt)}</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              {isLive
                ? hasUnpublished
                  ? `Customers still see version ${agent.publishedVersion}. Your saved draft stays private until you publish it.`
                  : `Customers see version ${agent.publishedVersion}. Everything in this form is live.`
                : 'This agent has no live version yet. The customer demo will offer its services once you publish.'}
            </p>

            {dirty && (
              <InlineAlert tone="neutral" className="mt-3">
                Save your draft first — publishing only includes saved changes.
              </InlineAlert>
            )}
            {!dirty && isLive && !hasUnpublished && (
              <p className="mt-3 rounded-lg border border-line bg-background px-3 py-2 text-xs text-muted-foreground">
                No changes to publish. Edit the form and save a draft to publish a new version.
              </p>
            )}

            <div className="mt-4 flex flex-col gap-2">
              <Button
                disabled={!canPublish}
                onClick={() => {
                  setPublishNote('')
                  setPublishError(null)
                  setPublishOpen(true)
                }}
              >
                Publish version {nextVersion}
              </Button>
              {hasUnpublished && (
                <Button variant="outline" onClick={() => setDiscardOpen(true)}>
                  Discard unpublished draft
                </Button>
              )}
            </div>
            {publishedSnapshot && (
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                Live: v{publishedSnapshot.version}, published {formatTimestamp(publishedSnapshot.savedAt)}.
              </p>
            )}
          </SectionCard>

          <SectionCard
            title="Test agent"
            description="Runs against your current form values."
            actions={<SimulatedPill />}
          >
            <label htmlFor="agent-test" className="sr-only">
              Sample customer message
            </label>
            <Textarea
              id="agent-test"
              value={testInput}
              onChange={(event) => setTestInput(event.target.value)}
              rows={2}
              placeholder="Ask what a customer would ask…"
              className="bg-card"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {TEST_PROMPTS[company.kind].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => setTestInput(prompt)}
                  className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <Button variant="secondary" className="mt-3 w-fit" onClick={runTest} disabled={!testInput.trim()}>
              <Play aria-hidden />
              Run test
            </Button>

            {testResult && (
              <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
                <p className="text-[10px] font-medium tracking-[0.1em] text-muted-foreground uppercase">Customer</p>
                <p className="rounded-2xl rounded-tl-md bg-secondary px-3 py-2 text-[0.83rem] leading-relaxed">
                  {testResult.message}
                </p>
                <p className="mt-1.5 flex items-center gap-1.5 text-[10px] font-medium tracking-[0.1em] text-muted-foreground uppercase">
                  <VoicyMark className="size-4 text-primary" />
                  Voicy
                  {testResult.handoff && <Pill tone="terracotta">Handoff</Pill>}
                </p>
                <p className="rounded-2xl rounded-tl-md border border-border bg-card px-3 py-2 text-[0.83rem] leading-relaxed">
                  {testResult.reply}
                </p>
                <div className="mt-1.5 rounded-lg border border-dashed border-border bg-background px-3 py-2.5">
                  <p className="text-[10px] font-medium tracking-[0.1em] text-muted-foreground uppercase">
                    Why Voicy answered this way
                  </p>
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {testResult.trace.map((item) => (
                      <li key={item} className="flex gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                        <span aria-hidden className="mt-1.5 size-1 shrink-0 rounded-full bg-terracotta" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Simulated locally — no customer sees this test, and nothing is sent to a channel.
                </p>
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Version history"
            description="Every published version is kept. Restoring loads it into the draft."
            bodyClassName="p-0"
          >
            {versions.length === 0 ? (
              <p className="p-4 text-sm leading-relaxed text-muted-foreground">
                Nothing published yet. Publish your first version to start a history.
              </p>
            ) : (
              <ol className="divide-y divide-line">
                {versions.map((version) => {
                  const isCurrent = version.version === agent.publishedVersion
                  const matchesDraft = JSON.stringify(version.snapshot) === JSON.stringify(draft)
                  return (
                    <li key={version.version} className="flex flex-col gap-1.5 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Pill tone={isCurrent ? 'forest' : 'neutral'}>v{version.version}</Pill>
                          {isCurrent && <span className="text-[11px] text-muted-foreground">live</span>}
                        </div>
                        <Button
                          variant="outline"
                          size="xs"
                          disabled={matchesDraft}
                          onClick={() => setRestoreVersion(version.version)}
                        >
                          <RotateCcw aria-hidden />
                          Restore
                        </Button>
                      </div>
                      <p className="text-[0.83rem] leading-relaxed">{version.note}</p>
                      <p className="text-[11px] text-muted-foreground">{formatTimestamp(version.savedAt)}</p>
                    </li>
                  )
                })}
              </ol>
            )}
          </SectionCard>

          <Button variant="ghost" className="justify-start text-muted-foreground" onClick={goKnowledge}>
            <BookOpenText aria-hidden />
            Edit knowledge & prompts
          </Button>
        </div>
      </div>

      {/* Publish confirmation */}
      <Dialog open={publishOpen} onOpenChange={setPublishOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Publish version {nextVersion}?</DialogTitle>
            <DialogDescription>
              This becomes the live configuration for {company.name}. Customers on voice and WhatsApp will get these
              rules immediately. Earlier versions stay in history.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-line bg-background px-3 py-2.5 text-xs leading-relaxed">
            <p className="font-medium">{agent.config.name}</p>
            <p className="mt-1 text-muted-foreground">
              {draft.services.length} service{draft.services.length === 1 ? '' : 's'} · {draft.bookingDurationMin} min
              bookings · {draft.capacityPerSlot} per slot · {draft.languages.join(', ')} · handoff{' '}
              {draft.handoff.enabled ? 'on' : 'off'}
            </p>
          </div>
          <Field label="What changed?" htmlFor="publish-note" hint="Shown in version history for your team.">
            <Input
              id="publish-note"
              value={publishNote}
              onChange={(event) => setPublishNote(event.target.value)}
              placeholder={`Published version ${nextVersion}`}
              className="h-9 bg-card"
              autoComplete="off"
            />
          </Field>
          {publishError && <InlineAlert tone="terracotta">{publishError}</InlineAlert>}
          <div className="flex flex-col-reverse gap-2 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setPublishOpen(false)}>
              Not yet
            </Button>
            <Button onClick={handlePublish}>Publish v{nextVersion}</Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard unpublished draft?"
        description={
          agent.publishedVersion !== null
            ? `All unpublished changes — including any unsaved edits in the form — will be removed, and version ${agent.publishedVersion} stays live.`
            : 'All unpublished changes will be removed.'
        }
        confirmLabel="Discard draft"
        cancelLabel="Keep editing"
        destructive
        onConfirm={() => {
          const result = discardAgentDraft(agent.id)
          if (result.ok) toast.success('Draft discarded')
          else toast.error(result.error)
        }}
      />

      <ConfirmDialog
        open={restoreVersion !== null}
        onOpenChange={(open) => !open && setRestoreVersion(null)}
        title={`Restore version ${restoreVersion}?`}
        description="This loads the older configuration into the draft. Customers keep the current live version until you publish."
        confirmLabel="Load into draft"
        cancelLabel="Cancel"
        onConfirm={() => {
          if (restoreVersion === null) return
          const result = restoreAgentVersion(agent.id, restoreVersion)
          if (result.ok) toast.success(`Version ${restoreVersion} loaded into the draft`)
          else toast.error(result.error)
          setRestoreVersion(null)
        }}
      />
    </div>
  )
}
