'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Building2 } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useVoicy } from '@/lib/store'

type ScopeValue = {
  scopeId: string
  setScopeId: (id: string) => void
  scopedCompanyId: string | null
}

const ScopeContext = createContext<ScopeValue | null>(null)
const SCOPE_KEY = 'voicy.platform.scope'

export function PlatformScopeProvider({ children }: { children: ReactNode }) {
  const [scopeId, setScopeState] = useState('all')

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SCOPE_KEY)
      if (saved) setScopeState(saved)
    } catch {
      // Ignore unreadable storage.
    }
  }, [])

  const setScopeId = useCallback((id: string) => {
    setScopeState(id)
    try {
      window.localStorage.setItem(SCOPE_KEY, id)
    } catch {
      // Ignore unwritable storage.
    }
  }, [])

  return (
    <ScopeContext.Provider value={{ scopeId, setScopeId, scopedCompanyId: scopeId === 'all' ? null : scopeId }}>
      {children}
    </ScopeContext.Provider>
  )
}

export function usePlatformScope(): ScopeValue {
  const ctx = useContext(ScopeContext)
  if (!ctx) throw new Error('usePlatformScope must be used inside PlatformScopeProvider')
  return ctx
}

export function CompanySwitcher() {
  const { db } = useVoicy()
  const { scopeId, setScopeId } = usePlatformScope()
  const items = [
    { value: 'all', label: 'All companies' },
    ...db.companies.map((c) => ({
      value: c.id,
      label: c.active ? c.name : `${c.name} (inactive)`,
    })),
  ]
  const valid = items.some((i) => i.value === scopeId) ? scopeId : 'all'

  return (
    <div className="flex flex-col gap-1.5">
      <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">
        <Building2 className="size-3" aria-hidden />
        Working scope
      </span>
      <Select
        items={items}
        value={valid}
        onValueChange={(value) => setScopeId((value as string) ?? 'all')}
      >
        <SelectTrigger className="w-full bg-card" aria-label="Company scope">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
