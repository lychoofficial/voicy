'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ChevronRight, Plus, Save, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { usePlatformScope } from '@/components/voicy/platform-scope'
import {
  EmptyState,
  Field,
  InlineAlert,
  PageHeader,
  Pill,
  SectionCard,
} from '@/components/voicy/ui'
import { relativeTime } from '@/lib/date'
import { agentOf, companyById, knowledgeOf } from '@/lib/queries'
import { uid, useVoicy } from '@/lib/store'
import type { Faq } from '@/lib/types'

type Draft = { faqs: Faq[]; serviceInfo: string; policies: string; instructions: string }

export default function KnowledgePage() {
  const { db, updateKnowledge } = useVoicy()
  const { scopedCompanyId } = usePlatformScope()
  const [companyId, setCompanyId] = useState(
    () => scopedCompanyId ?? db.companies.find((company) => company.active)?.id ?? db.companies[0]?.id ?? '',
  )
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<string | null>(null)

  const company = companyById(db, companyId) ?? db.companies[0]
  const knowledge = company ? knowledgeOf(db, company.id) : undefined
  const agent = company ? agentOf(db, company.id) : undefined

  useEffect(() => {
    if (scopedCompanyId) setCompanyId(scopedCompanyId)
  }, [scopedCompanyId])

  useEffect(() => {
    if (!knowledge) {
      setDraft(null)
      return
    }
    setDraft({
      faqs: knowledge.faqs.map((faq) => ({ ...faq })),
      serviceInfo: knowledge.serviceInfo,
      policies: knowledge.policies,
      instructions: knowledge.instructions,
    })
    setError(null)
  }, [knowledge?.companyId, knowledge?.updatedAt])

  if (!company || !knowledge || !draft) {
    return (
      <SectionCard>
        <EmptyState
          icon={Plus}
          title="No companies to document yet"
          description="Create a company first, then add the FAQs, services and policies Voicy should know."
          action={<Button render={<Link href="/platform/companies" />}>Go to companies</Button>}
        />
      </SectionCard>
    )
  }

  const companyItems = db.companies.map((item) => ({ value: item.id, label: item.name }))

  const dirty =
    JSON.stringify(draft) !==
    JSON.stringify({
      faqs: knowledge.faqs,
      serviceInfo: knowledge.serviceInfo,
      policies: knowledge.policies,
      instructions: knowledge.instructions,
    })

  const setDraftField = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev))
    setError(null)
  }

  const updateFaq = (id: string, patch: Partial<Faq>) => {
    setDraftField(
      'faqs',
      draft.faqs.map((faq) => (faq.id === id ? { ...faq, ...patch } : faq)),
    )
  }

  const addFaq = () => {
    setDraftField('faqs', [...draft.faqs, { id: uid('faq'), question: '', answer: '' }])
  }

  const removeFaq = (id: string) => {
    setDraftField(
      'faqs',
      draft.faqs.filter((faq) => faq.id !== id),
    )
  }

  const handleSave = () => {
    setError(null)
    const incomplete = draft.faqs.some((faq) => !faq.question.trim() || !faq.answer.trim())
    if (incomplete) {
      setError('Every FAQ needs both a question and an answer. Complete or remove the empty ones.')
      return
    }
    if (draft.instructions.trim().length < 20) {
      setError('Answering instructions need at least 20 characters.')
      return
    }
    if (draft.faqs.length > 25) {
      setError('Keep the knowledge base to 25 FAQs or fewer so answers stay focused.')
      return
    }
    const result = updateKnowledge(company.id, {
      faqs: draft.faqs.map((faq) => ({ id: faq.id, question: faq.question.trim(), answer: faq.answer.trim() })),
      serviceInfo: draft.serviceInfo.trim(),
      policies: draft.policies.trim(),
      instructions: draft.instructions.trim(),
    })
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success(`Knowledge saved for ${company.name}`)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow={scopedCompanyId ? 'Company scope' : 'Company-scoped content'}
        title="Knowledge & Prompts"
        description="What Voicy knows for each company: FAQs, service information, policies and answering instructions. Saved changes are used by the live agent straight away."
      />

      <SectionCard bodyClassName="p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="w-full max-w-sm">
            <Field label="Editing company" htmlFor="knowledge-company" hint="Knowledge belongs to one company at a time.">
              <Select
                items={companyItems}
                value={company.id}
                onValueChange={(value) => setCompanyId((value as string) ?? company.id)}
              >
                <SelectTrigger id="knowledge-company" className="h-9 w-full bg-card" aria-label="Editing company">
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
            </Field>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {company.active ? <Pill tone="forest">Active company</Pill> : <Pill tone="muted">Deactivated company</Pill>}
            <span className="text-xs text-muted-foreground">Last saved {relativeTime(knowledge.updatedAt)}</span>
            {agent && (
              <Button variant="outline" size="sm" render={<Link href={`/platform/agents/${agent.id}`} />}>
                Configure agent
                <ChevronRight aria-hidden />
              </Button>
            )}
          </div>
        </div>
      </SectionCard>

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <SectionCard
          title="Answering instructions"
          description="How Voicy should behave for this company. Used alongside the agent's system instructions."
        >
          <Field
            label="Prompt guidance"
            htmlFor="knowledge-instructions"
            hint="Tone, what to confirm before booking, and anything Voicy must avoid saying."
          >
            <Textarea
              id="knowledge-instructions"
              value={draft.instructions}
              onChange={(event) => setDraftField('instructions', event.target.value)}
              rows={6}
              className="min-h-36 bg-card leading-relaxed"
            />
          </Field>
        </SectionCard>

        <SectionCard
          title="Service information"
          description="Practical details about services, prices, location and access that Voicy can quote."
        >
          <Field label="Service notes" htmlFor="knowledge-service-info">
            <Textarea
              id="knowledge-service-info"
              value={draft.serviceInfo}
              onChange={(event) => setDraftField('serviceInfo', event.target.value)}
              rows={6}
              className="min-h-36 bg-card leading-relaxed"
            />
          </Field>
        </SectionCard>
      </div>

      <SectionCard
        title="Policies"
        description="Cancellation, late arrival, payment and anything else a customer needs to know before booking."
      >
        <Field label="Policy notes" htmlFor="knowledge-policies">
          <Textarea
            id="knowledge-policies"
            value={draft.policies}
            onChange={(event) => setDraftField('policies', event.target.value)}
            rows={4}
            className="bg-card leading-relaxed"
          />
        </Field>
      </SectionCard>

      <SectionCard
        title={`FAQs (${draft.faqs.length})`}
        description="Short, frequent questions. Voicy quotes these answers directly when a customer asks."
        actions={
          <Button variant="outline" size="sm" onClick={addFaq} disabled={draft.faqs.length >= 25}>
            <Plus aria-hidden />
            Add FAQ
          </Button>
        }
      >
        {draft.faqs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
            <p className="text-sm font-medium">No FAQs yet</p>
            <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
              Add the questions your front desk hears most — opening hours, new customers, parking, policies.
            </p>
            <Button variant="outline" className="mt-4" onClick={addFaq}>
              <Plus aria-hidden />
              Add the first FAQ
            </Button>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {draft.faqs.map((faq, index) => (
              <li key={faq.id} className="rounded-xl border border-border bg-background p-3">
                <div className="flex items-center justify-between gap-2 pb-2.5">
                  <span className="text-[11px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                    FAQ {index + 1}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Remove FAQ ${index + 1}`}
                    title="Remove FAQ"
                    onClick={() => removeFaq(faq.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </div>
                <div className="flex flex-col gap-2.5">
                  <div>
                    <label htmlFor={`faq-q-${faq.id}`} className="sr-only">
                      FAQ {index + 1} question
                    </label>
                    <Input
                      id={`faq-q-${faq.id}`}
                      value={faq.question}
                      onChange={(event) => updateFaq(faq.id, { question: event.target.value })}
                      placeholder="Question, e.g. Do you accept new patients?"
                      className="h-9 bg-card"
                      autoComplete="off"
                    />
                  </div>
                  <div>
                    <label htmlFor={`faq-a-${faq.id}`} className="sr-only">
                      FAQ {index + 1} answer
                    </label>
                    <Textarea
                      id={`faq-a-${faq.id}`}
                      value={faq.answer}
                      onChange={(event) => updateFaq(faq.id, { answer: event.target.value })}
                      placeholder="Answer Voicy should give, in one or two sentences."
                      rows={2}
                      className="bg-card"
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      {error && <InlineAlert tone="terracotta">{error}</InlineAlert>}

      <div className="sticky bottom-4 z-20 flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-[0_10px_30px_-18px_rgba(36,38,34,0.4)] sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {dirty ? `Unsaved changes to ${company.name}’s knowledge base.` : `Saved. Voicy uses this knowledge for ${company.name}.`}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            disabled={!dirty}
            onClick={() => {
              setDraft({
                faqs: knowledge.faqs.map((faq) => ({ ...faq })),
                serviceInfo: knowledge.serviceInfo,
                policies: knowledge.policies,
                instructions: knowledge.instructions,
              })
              setError(null)
            }}
          >
            Reset
          </Button>
          <Button disabled={!dirty} onClick={handleSave}>
            <Save aria-hidden />
            Save knowledge
          </Button>
        </div>
      </div>
    </div>
  )
}
