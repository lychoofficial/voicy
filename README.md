# Voicy — AI receptionist frontend prototype

Voicy is an AI receptionist platform. Businesses use Voicy to answer customer calls and
WhatsApp messages, handle inquiries, and book appointments. This repository is a complete, polished **frontend
prototype**: a public website, shared login, a platform-admin console, a company-admin workspace, and a customer demo —
all driven by one typed data layer with browser-local persistence.

> Prototype notice: authentication, calls, WhatsApp messages, channel connections and email notifications are
> simulated. Accounts and records live in this browser's `localStorage` under `voicy.prototype.v1`. Nothing is sent
> to a real phone number, WhatsApp account, payment provider or inbox.

---

## Setup

```bash
pnpm install
pnpm dev       # http://localhost:3000
pnpm build     # production build
pnpm start     # serve the production build
```

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui (Base UI primitives), Lucide icons,
Geist + Geist Mono via `next/font`, Sonner for toasts. No backend or environment variables are required.

To start from fresh seed data, clear `voicy.prototype.v1` from the browser's local storage (or open DevTools → Application
→ Local Storage → delete the key) and reload.

## Deploy to Vercel

Voicy is a static-friendly Next.js app with **no required environment variables**, so it deploys to Vercel as-is:

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. In [Vercel](https://vercel.com), choose **Add New → Project** and import the repository.
3. Framework preset: **Next.js** (auto-detected). Package manager: **pnpm** (auto-detected from `packageManager` in
   `package.json`). No env vars or build settings need to be changed — `pnpm build` produces `.next`, which Vercel serves.
4. Click **Deploy**. The site is live at the generated `*.vercel.app` URL.

Notes:

- All data lives in each visitor's browser (`localStorage`), so no database, secrets or serverless functions are needed.
- If you later add a real backend, add its URL as an environment variable in **Project → Settings → Environment
  Variables** and prefix it with `NEXT_PUBLIC_` only if the client bundle must read it.
- Custom domain: **Project → Settings → Domains**.

## Demo accounts

All passwords are demo-only and stored in plain text in this browser for the prototype. On `/login`, the **Demo
accounts** panel fills the form with one click (it only lists seeded accounts that still match the stored records).

| Role | Name | Email | Password | Lands on |
|---|---|---|---|---|
| Platform admin | Lena Voss | `platform@voicy.demo` | `platform2026` | `/platform` |
| Company admin | Amara Okafor | `amara@northside.demo` | `northside2026` | `/app` |
| Company admin | Sofia Marchetti | `sofia@lumen.demo` | `lumen2026` | `/app` |
| Company admin | Devon Clarke | `devon@cedar.demo` | `cedar2026` | `/app` |
| Customer | Riley Morgan | `customer@voicy.demo` | `customer2026` | `/demo` |

Seeded companies: **Northside Family Clinic** (clinic, two bookings per slot), **Lumen Hair Studio** (salon, one booking
per slot), **Cedar Dental Care** (clinic, WhatsApp channel paused, unpublished agent draft). There is also a deactivated
Cedar admin (`jonah@cedar.demo`, inactive) to exercise account status.

Platform admins are seeded, never created from the UI, and cannot be deactivated in the prototype. Admin accounts can
only be created by a platform admin (Users → New admin). The only public registration link is **Create customer account**
on `/login`, which leads to `/signup` and always creates a customer.

## Route structure

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Landing page: header, hero with composed product scene, three-step workflow, clinic & salon use cases, final CTA, footer |
| `/login` | Public (redirects signed-in users to their home) | One email + password form; routes by the authenticated account's role |
| `/signup` | Public | Customer signup only; respects the platform "Allow public customer signup" setting |
| `/demo` | Public (guests, customers, admins) | Customer demo: choose a sample business, simulate a voice call or WhatsApp chat, book, confirm, reset |
| `/app` | Company admin | Dashboard (today's appointments, unread, pending requests, activity) |
| `/app/appointments` | Company admin | Calendar and list views, search/status/date filters, create, reschedule, complete, cancel |
| `/app/inbox` | Company admin | Two-pane inbox, transcript, linked appointment, reply as staff, resolve/reopen, return handoff to Voicy |
| `/app/profile` | Company admin | Edit name, email and phone |
| `/app/settings` | Company admin | Company display (greeting, booking notice, notification email), notification preferences, read-only hours |
| `/platform` | Platform admin | Scoped overview: metrics, company table or company snapshot, handoffs, pending bookings, activity |
| `/platform/companies` | Platform admin | Search/filter, create, edit, activate/deactivate, open record |
| `/platform/companies/[id]` | Platform admin | Company record: admins, agent, knowledge summary, channels, upcoming appointments, activity |
| `/platform/users` | Platform admin | Admins & customers tabs; create/edit/assign/deactivate admins; deactivate customers |
| `/platform/agents` | Platform admin | Agent cards with live/draft state |
| `/platform/agents/[id]` | Platform admin | Agent studio: instructions, services, hours, booking rules, languages, handoff, test, publish, version history, restore |
| `/platform/knowledge` | Platform admin | Company-scoped FAQs, service info, policies and prompt guidance |
| `/platform/channels` | Platform admin | Voice/WhatsApp configuration, pause/resume, edit identifier, clearly labelled simulated connections |
| `/platform/appointments` | Platform admin | Cross-company search, company + status filters, record drawer, transcript deep link |
| `/platform/inbox` | Platform admin | Read-only cross-company conversations with filters and linked appointments |
| `/platform/settings` | Platform admin | Platform-wide settings vs company-scoped display settings |

Route guards live in `hooks/use-role-guard.ts` and each role's `layout.tsx`. They are a prototype convenience, **not a
security boundary**. The store's mutations also re-check the session role and company ownership before writing, mirroring
the checks a backend must perform.

### Role capability summary

| Capability | Platform admin | Company admin | Customer |
|---|---|---|---|
| Landing, login, public demo | Yes | Yes | Yes |
| Own company's appointments, inbox, profile, settings | — | Yes (own company only) | — |
| Create/edit/deactivate companies, admins, agents, knowledge, channels, platform settings | Yes | — | — |
| View all companies' appointments/inbox | Yes (read-only for records) | — | — |
| Book through the customer demo | Yes | Yes | Yes (prefilled name/phone) |

Company admins never see other companies, agent prompts, integrations, technical configuration or platform navigation.
The company admin sidebar contains only Dashboard, Appointments, Inbox, Profile, Settings and Logout.

## How the demo writes to the workspace

1. `/demo` loads the **published snapshot** of the selected company's agent (greeting, enabled services, capacity).
2. The booking form computes live availability from the same `getSlots` helper the admin calendar uses: open hours ×
   booking duration × capacity × non-cancelled appointments × current time.
3. **Confirm booking** calls `bookFromDemo`, which re-validates the company active state, channel active state, published
   agent, service and slot inside one store transaction. It rejects a second confirmation for the same demo session
   (duplicate guard) and any slot at capacity (overlap guard).
4. On success it writes an appointment (`source: demo`, `status: confirmed`), a conversation (`unread: true`,
   `simulated: true`, linked to the appointment), all transcript messages, a system confirmation message with the
   reference, and an activity entry.
5. The booking immediately appears in that company's `/app/appointments`, `/app/inbox` and dashboard metrics, and in the
   platform console's scoped views.
6. **Reset demo** removes the conversations, messages and appointments created by the current demo session and rotates
   the session id. Seed records and staff-created bookings are untouched.

## Architecture

```
app/                       routes (App Router, all interactive pages are client components)
  app/                     company admin workspace
  platform/                platform admin console
  demo/                    customer demo
  login/, signup/          authentication
components/
  ui/                      shadcn/ui primitives (Base UI)
  voicy/                   brand, app shell, UI kit, booking calendar/slots, conversation thread,
                           appointment detail, platform scope switcher, metric card
  landing/                 hero scene and marketing sections
  auth/                    auth shell, password field, demo account picker
  app-admin/, platform/, demo/   feature components
hooks/use-role-guard.ts    client route guard
lib/
  types.ts                 domain models (Company, User, Agent, Knowledge, Channel,
                           ServiceItem, Appointment, Conversation, Message, Activity, ...)
  seed.ts                  three companies, users, services, agents, knowledge, channels,
                           appointments, conversations, messages and activity
  store.tsx                VoicyProvider: load/persist, session, all typed mutations
  queries.ts               selectors and derived metrics shared by dashboards and demo
  availability.ts          hours, slot generation, overlap/capacity validation
  date.ts                  local-date and formatting helpers
  agent-test.ts            deterministic test simulator for the agent studio
```

### Data model (summary)

- **Company** — `id, name, kind (clinic|salon), tagline, address, phone, whatsapp, email, active, createdAt, hours` (per
  weekday `{open, close}` or `null`)`, display` (greeting, bookingNotice, notifyEmail, timezone).
- **User** — `id, name, email, password (demo-only), role (platform-admin|admin|customer), companyId, phone, active,
  createdAt, lastLoginAt, preferences` (bookingAlerts, handoffAlerts, dailyDigest).
- **Agent** — `id, companyId, status (draft|published), publishedVersion, config` (`name, greeting, instructions,
  services[], hours, bookingDurationMin, capacityPerSlot, languages[], handoff{enabled, trigger, transferTo}`)`,
  versions[]` (snapshot + note + savedAt)`, updatedAt`. Saving edits creates a draft; publishing snapshots the config as
  the next version; restoring loads an old snapshot into the draft.
- **Knowledge** — `companyId, faqs[]{id, question, answer}, serviceInfo, policies, instructions, updatedAt`.
- **Channel** — `id, companyId, type (voice|whatsapp), status (active|paused), simulated, identifier, updatedAt`.
- **ServiceItem** — `id, companyId, name, durationMin, price, description`.
- **Appointment** — `id, reference, companyId, customerName, customerPhone, serviceId, serviceName, date (YYYY-MM-DD),
  time (HH:mm), durationMin, status (confirmed|pending|cancelled|completed), channel (voice|whatsapp|phone|in-person),
  source (demo|staff|seed), conversationId, notes, createdAt, updatedAt`.
- **Conversation** — `id, companyId, channel (voice|whatsapp), customerName, customerPhone, status
  (open|handed_off|resolved), unread, handoff, appointmentId, startedAt, lastMessageAt, simulated, demoSessionId, source`.
- **Message** — `id, conversationId, role (customer|voicy|staff|system), text, at`.
- **Activity** — `id, companyId|null, kind, text, at`; every mutation appends one (capped at 300).
- **PlatformSettings** — `name, supportEmail, defaultBookingDurationMin, defaultCapacityPerSlot, allowCustomerSignup,
  timezone, maintenanceNotice`.

Companies, users, agents, knowledge and channels are stored as flat arrays keyed by `companyId`. All reads in the admin
workspace go through the session user's `companyId` (via `queries.ts`), and every mutation re-checks ownership.

### Availability rules

- Slots start at `hours.open` and step every 30 minutes, and must finish before `hours.close`.
- A slot is taken when the number of overlapping non-cancelled appointments for that company reaches the agent's
  `capacityPerSlot` (default from `PlatformSettings`).
- Slots already in the past are never bookable.
- The same validator runs for staff booking, rescheduling (ignoring the appointment being moved) and demo confirmation.

## Moving to a FastAPI backend

The prototype keeps every rule it can in the client, but a real deployment must treat all of it as untrusted. The
following are the integration points, mapped to the current `lib/store.tsx` actions.

### What the backend must enforce

1. **Authentication** — replace `login` / `signup` / `logout` with FastAPI endpoints. Verify hashed passwords (Argon2 or
   bcrypt), issue an HttpOnly, Secure, SameSite session cookie or short-lived JWT plus refresh rotation, and set
   `SameSite=None; Secure` only if the API is on another site. Never store or return plain-text passwords. Apply rate
   limits and lockouts on login, and require email verification if signup stays public.
2. **Session-derived identity** — every protected request resolves the caller from the credential, never from a
   `userId`/`role`/`companyId` field in the request body.
3. **Authorization on every request** — enforce a policy table in a FastAPI dependency:
   - `platform-admin`: company CRUD, admin create/edit/deactivate, agent config/publish/restore, knowledge, channels,
     platform settings, read-only company records.
   - `admin`: only rows where `company_id == session.user.company_id`; may update own profile/preferences, own company
     display, and create/reschedule/cancel/complete own company's appointments; reply to own company's conversations.
     Must not receive agent instructions, prompts, channels, platform settings or other companies' records.
   - `customer`: signup/login, own profile, and the demo endpoints. No admin routes.
   - Return `404` (not `403`) for resources outside the caller's company where existence is sensitive.
4. **Server-side validation** — mirror the store's checks: role/ownership, uniqueness of email and company name, field
   lengths and formats, password length, service belongs to company, agent services non-empty, hours `open < close`,
   duration/capacity ranges. Validate an allowlist of writable fields per endpoint; do not mass-assign request JSON.
5. **Booking integrity** — wrap availability check + insert in a single transaction with row/table locking (e.g.
   `SELECT ... FOR UPDATE` on the company or a unique slot/capacity constraint). Re-check company active, channel active,
   published agent, service enabled, slot inside hours, not in the past, and capacity not exceeded. The client sends a
   demo `session_id`; reject a second appointment for the same `(session_id, company_id)` with a unique index to prevent
   duplicate confirmations. Generate appointment references server-side.
6. **Demo reset** — delete by `(demo_session_id, source='demo')` server-side; the caller may only delete their own demo
   session id.
7. **Activity & derived metrics** — compute `activity` rows in the same transaction as the mutation; compute dashboard
   metrics with SQL aggregates instead of shipping full tables to the browser.
8. **Channel simulation** — `simulated: true` is a server-owned flag. Real voice/WhatsApp webhooks must verify provider
   signatures, be idempotent by provider message id, and never trust transcript text as structured booking data.
9. **Testing the agent** — `/platform/agents/{id}/test` should call the LLM server-side with the caller's draft (only
   platform-admin) and never persist the result as a customer conversation.
10. **Transport & headers** — HTTPS only, CORS allowlist for the Next.js origin, CSRF protection for cookie-auth
    mutations (e.g. double-submit token), request size limits, and structured audit logs for every platform-admin action.

### Endpoint mapping

| UI action (`lib/store.tsx`) | Suggested FastAPI route | Who |
|---|---|---|
| `login` / `logout` | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` | Public / session |
| `signup` | `POST /auth/signup/customer` (refuses unless `allow_customer_signup`) | Public |
| `updateProfile`, `updatePreferences` | `PATCH /me`, `PATCH /me/preferences` | Any signed-in user |
| `updateCompanyDisplay` | `PATCH /companies/{id}/settings` | Admin of company, platform-admin |
| `updateCompanyHours` | `PATCH /companies/{id}/hours` | Platform-admin (via agent config) |
| `createCompany`, `updateCompany`, `setCompanyActive` | `/platform/companies...` | Platform-admin |
| `createAdmin`, `updateUser`, `setUserActive` | `/platform/users...` | Platform-admin |
| `updateAgentConfig`, `publishAgent`, `discardAgentDraft`, `restoreAgentVersion` | `/platform/agents/{id}`, `/publish`, `/discard`, `/restore/{version}` | Platform-admin |
| `updateKnowledge` | `PUT /platform/companies/{id}/knowledge` | Platform-admin |
| `updateChannel` | `PATCH /platform/channels/{id}` | Platform-admin |
| `updatePlatformSettings` | `PATCH /platform/settings` | Platform-admin |
| `createAppointment`, `rescheduleAppointment`, `setAppointmentStatus` | `/companies/{id}/appointments...` | Admin of company (platform-admin read-only) |
| `sendStaffMessage`, `setConversationUnread`, `setConversationResolved`, `releaseHandoff` | `/companies/{id}/conversations/{cid}...` | Admin of company |
| `bookFromDemo` | `POST /demo/companies/{id}/book` with `{session_id, service_id, date, time, channel, customer, transcript}` | Public or customer; server re-validates everything |
| `resetDemo` | `POST /demo/reset` with `{session_id}` | Public or customer |

Suggested PostgreSQL sketch: `companies`, `company_hours`, `users` (with `role`, `company_id`, `is_active`), `services`,
`agents` + `agent_versions`, `knowledge` + `knowledge_faqs`, `channels`, `appointments` (unique partial index on demo
session to block duplicates, and an exclusion/constraint strategy for capacity), `conversations`, `messages`, `activity`,
`platform_settings`. Replace `localStorage` with these tables; the TypeScript interfaces in `lib/types.ts` map 1:1 to
columns. Seed the three companies through a migration or script.

### Where the prototype's client-side guards are

- `hooks/use-role-guard.ts` — redirects unauthenticated or wrong-role users.
- `app/app/layout.tsx`, `app/platform/layout.tsx` — role layouts, inactive company handling, scoped navigation.
- `lib/store.tsx` — `isPlatformAdmin`, `isCompanyAdmin`, `validateSlot`, and per-mutation checks. These are the exact
  rules to port server-side; they are intentionally duplicated with the UI to keep the prototype honest, but the backend
  must be the source of truth.

## Quality notes

- Accessibility: semantic landmarks, skip link in the workspace shell, labelled inputs, `aria-pressed` toggles,
  `aria-current` navigation, focus-visible rings, keyboard-accessible dialogs/drawers (Base UI), screen-reader status
  messages on filters, and reduced-motion support that disables every animation.
- Responsive: landing page reflows the product scene without overlapping text; admin tables switch to stacked rows on
  small screens; platform tables scroll horizontally as a desktop-first console; inbox switches between list and detail
  panes on mobile.
- Every visible button, link, filter and menu action is wired to store state or navigation. Empty, loading, validation,
  error and success states are included for each flow.
- Emails, SMS, real telephony and WhatsApp are intentionally absent. `Content-Security-Policy-Report-Only` and baseline
  security headers are set in `next.config.mjs`.

## License

MIT — see [LICENSE](LICENSE).
