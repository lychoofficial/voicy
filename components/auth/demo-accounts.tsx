'use client'

import { ArrowUpRight } from 'lucide-react'
import { Pill } from '@/components/voicy/ui'
import { useVoicy } from '@/lib/store'
import { DEMO_ACCOUNTS } from '@/lib/seed'

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function DemoAccounts({ onPick }: { onPick: (email: string, password: string) => void }) {
  const { db } = useVoicy()
  const accounts = DEMO_ACCOUNTS.filter((account) =>
    db.users.some(
      (user) => user.email.toLowerCase() === account.email && user.password === account.password && user.active,
    ),
  )

  if (accounts.length === 0) return null

  return (
    <section aria-labelledby="demo-accounts-heading" className="mt-8 rounded-xl border border-dashed border-border bg-card/70 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 id="demo-accounts-heading" className="text-xs font-semibold">
          Demo accounts
        </h2>
        <Pill tone="terracotta">Demo only</Pill>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
        Pick an account to fill the form. Passwords live in this browser only.
      </p>
      <ul className="mt-2 divide-y divide-line">
        {accounts.map((account) => (
          <li key={account.email}>
            <button
              type="button"
              onClick={() => onPick(account.email, account.password)}
              className="flex w-full items-center gap-3 rounded-lg px-1.5 py-2.5 text-left transition-colors hover:bg-muted"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-forest-soft text-[10px] font-semibold text-primary">
                {initials(account.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2">
                  <span className="text-[13px] font-medium">{account.name}</span>
                  <span className="text-[10px] font-medium tracking-[0.08em] text-muted-foreground uppercase">
                    {account.role}
                  </span>
                </span>
                <span className="mt-0.5 block truncate font-mono text-[11px] text-muted-foreground">
                  {account.email} · {account.password}
                </span>
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
