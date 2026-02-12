# CLAUDE.md — ForexEdge Project Instructions

## Project Overview

ForexEdge is a forex-first AI trading coach and journal platform for prop firm and retail forex traders. It differentiates from generic trading journals (TraderSync, Edgewonk, Tradervue) by focusing exclusively on forex-specific analytics, prop firm compliance tracking, and proactive AI coaching.

**Target users**: Prop firm challenge traders (FTMO, MyFundedFX, The Funded Trader, E8) and independent forex traders globally. English-only.

**Business model**: Freemium SaaS with 4 tiers (Free / Starter $14/mo / Pro $29/mo / Elite $49/mo).

---

## Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | Next.js 16 (App Router) | Use Server Components by default, client only when needed |
| Language | TypeScript (strict mode) | No `any` types. Use Zod for runtime validation |
| Styling | Tailwind CSS v4 + shadcn/ui | Theme defined in DESIGN.md. Custom design tokens in globals.css |
| Database | Supabase (PostgreSQL) | Use Drizzle ORM. Row Level Security enabled |
| ORM | Drizzle ORM | Schema in `src/db/schema.ts` |
| Auth | Clerk | Middleware in `src/middleware.ts` |
| Payments | Stripe | Checkout + Customer Portal + Webhooks |
| File Storage | Cloudflare R2 | Trade screenshots, report exports |
| Cache | Upstash Redis | Session cache, rate limiting, background job dedup |
| Background Jobs | Inngest | AI analysis, daily snapshots, weekly reports, alerts |
| AI | Anthropic Claude API (claude-sonnet-4-20250514) | Trade analysis, chat, pattern detection |
| Email | Resend | Transactional emails, weekly digests, alerts |
| Charts | Recharts (standard) + D3 (custom heatmaps) | |
| State | Zustand + TanStack Query v5 | Zustand for UI state, TanStack for server state |
| Hosting | Vercel | Edge middleware for auth, ISR for marketing pages |
| Analytics | PostHog | Product analytics + feature flags |
| Validation | Zod | Shared schemas in `src/lib/validations/` |

---

## Project Structure

```
forexedge/
├── CLAUDE.md                          # This file
├── .env.local                         # Local env vars (never commit)
├── .env.example                       # Template for env vars
├── next.config.ts
├── tailwind.config.ts
├── drizzle.config.ts
├── tsconfig.json
├── package.json
│
├── public/
│   ├── fonts/
│   └── images/
│
├── src/
│   ├── app/                           # Next.js App Router
│   │   ├── (marketing)/               # Public pages (landing, pricing, blog)
│   │   │   ├── page.tsx               # Landing page
│   │   │   ├── pricing/page.tsx
│   │   │   └── blog/
│   │   │
│   │   ├── (auth)/                    # Auth pages
│   │   │   ├── sign-in/[[...sign-in]]/page.tsx
│   │   │   └── sign-up/[[...sign-up]]/page.tsx
│   │   │
│   │   ├── (dashboard)/               # Protected app (requires auth)
│   │   │   ├── layout.tsx             # Dashboard shell (sidebar + header)
│   │   │   ├── dashboard/page.tsx     # Main overview
│   │   │   ├── trades/
│   │   │   │   ├── page.tsx           # Trade list
│   │   │   │   ├── [id]/page.tsx      # Trade detail
│   │   │   │   └── import/page.tsx    # Manual entry / CSV fallback
│   │   │   ├── accounts/
│   │   │   │   ├── page.tsx           # Account list
│   │   │   │   └── [id]/page.tsx      # Account detail + prop firm rules
│   │   │   ├── analytics/
│   │   │   │   ├── page.tsx           # Full analytics dashboard
│   │   │   │   ├── sessions/page.tsx  # Session breakdown
│   │   │   │   ├── pairs/page.tsx     # Currency pair analysis
│   │   │   │   └── calendar/page.tsx  # Calendar heatmap view
│   │   │   ├── prop-firm/
│   │   │   │   └── page.tsx           # Prop firm compliance dashboard
│   │   │   ├── ai-coach/
│   │   │   │   ├── page.tsx           # AI insights feed
│   │   │   │   └── chat/page.tsx      # AI chat interface
│   │   │   ├── journal/
│   │   │   │   └── page.tsx           # Daily journal entries
│   │   │   └── settings/
│   │   │       ├── page.tsx           # General settings
│   │   │       ├── accounts/page.tsx  # Account management
│   │   │       └── billing/page.tsx   # Stripe portal
│   │   │
│   │   ├── api/                       # API Routes
│   │   │   ├── trades/
│   │   │   │   ├── route.ts           # CRUD trades
│   │   │   │   └── import/route.ts    # CSV import endpoint (fallback)
│   │   │   ├── accounts/route.ts
│   │   │   ├── api-keys/route.ts      # EA API key management
│   │   │   ├── analytics/route.ts     # Aggregated analytics queries
│   │   │   ├── ai/
│   │   │   │   ├── insights/route.ts  # Get/generate AI insights
│   │   │   │   └── chat/route.ts      # AI chat (streaming)
│   │   │   ├── webhooks/
│   │   │   │   ├── stripe/route.ts
│   │   │   │   ├── clerk/route.ts
│   │   │   │   └── ea/route.ts        # EA trade sync webhook (primary ingestion)
│   │   │   └── inngest/route.ts       # Inngest function handler
│   │   │
│   │   ├── layout.tsx                 # Root layout
│   │   └── globals.css                # Tailwind + custom design tokens
│   │
│   ├── components/
│   │   ├── ui/                        # shadcn/ui components
│   │   ├── dashboard/
│   │   │   ├── sidebar.tsx
│   │   │   ├── header.tsx
│   │   │   ├── stat-card.tsx
│   │   │   └── account-switcher.tsx
│   │   ├── trades/
│   │   │   ├── trade-table.tsx
│   │   │   ├── trade-form.tsx
│   │   │   ├── csv-uploader.tsx
│   │   │   └── trade-detail-modal.tsx
│   │   ├── analytics/
│   │   │   ├── analytics-card.tsx     # Reusable card wrapper
│   │   │   ├── chart-tooltip.tsx      # Recharts custom tooltip
│   │   │   ├── metric-toggle.tsx      # PnL/WinRate/Pips/Trades toggle
│   │   │   ├── filter-bar.tsx         # Date range + account filter
│   │   │   ├── equity-curve.tsx       # Recharts AreaChart
│   │   │   ├── session-chart.tsx      # Horizontal BarChart by session
│   │   │   ├── pair-breakdown.tsx     # Vertical BarChart + table
│   │   │   ├── day-heatmap.tsx        # D3 diverging-color SVG grid
│   │   │   └── calendar-view.tsx      # Month grid with PnL tinting
│   │   ├── prop-firm/
│   │   │   ├── compliance-gauge.tsx
│   │   │   ├── rule-tracker.tsx
│   │   │   └── risk-alert.tsx
│   │   ├── ai/
│   │   │   ├── insight-card.tsx
│   │   │   ├── chat-interface.tsx
│   │   │   └── weekly-summary.tsx
│   │   └── marketing/
│   │       ├── hero.tsx
│   │       ├── features.tsx
│   │       └── pricing-table.tsx
│   │
│   ├── db/
│   │   ├── schema.ts                  # Drizzle schema (all tables)
│   │   ├── migrations/                # Drizzle migrations
│   │   ├── index.ts                   # DB client singleton
│   │   └── queries/                   # Reusable query functions
│   │       ├── trades.ts
│   │       ├── accounts.ts
│   │       ├── analytics.ts
│   │       └── insights.ts
│   │
│   ├── lib/
│   │   ├── validations/               # Zod schemas
│   │   │   ├── trade.ts
│   │   │   ├── account.ts
│   │   │   └── prop-firm.ts
│   │   ├── utils/
│   │   │   ├── forex.ts               # Pip calc, session detection, pair utils
│   │   │   ├── prop-firm-rules.ts     # Compliance engine + presets
│   │   │   ├── csv-parser.ts          # MT4/MT5/cTrader CSV parsers (fallback)
│   │   │   └── analytics.ts           # Trade stats, equity curve, session/pair/calendar computations
│   │   ├── ai/
│   │   │   ├── client.ts              # Anthropic SDK setup
│   │   │   ├── prompts.ts             # System prompts for different AI tasks
│   │   │   ├── insights-generator.ts  # Generate insights from trade data
│   │   │   └── chat-handler.ts        # Handle AI chat with trade context
│   │   ├── chart-config.ts             # Recharts theme colors + axis/tooltip styles
│   │   ├── stripe.ts                  # Stripe helpers
│   │   ├── resend.ts                  # Email helpers
│   │   ├── redis.ts                   # Upstash Redis client
│   │   └── r2.ts                      # Cloudflare R2 helpers
│   │
│   ├── inngest/
│   │   ├── client.ts                  # Inngest client
│   │   └── functions/
│   │       ├── daily-snapshot.ts      # Nightly account snapshot
│   │       ├── weekly-report.ts       # Weekly AI summary generation
│   │       ├── compliance-check.ts    # Real-time prop firm compliance
│   │       └── insight-generation.ts  # Pattern detection pipeline
│   │
│   ├── hooks/
│   │   ├── use-trades.ts
│   │   ├── use-accounts.ts
│   │   ├── use-analytics.ts
│   │   └── use-ai-chat.ts
│   │
│   ├── stores/
│   │   ├── ui-store.ts               # Sidebar state, modals, etc.
│   │   └── filter-store.ts           # Date range, account, pair filters
│   │
│   ├── types/
│   │   └── index.ts                   # Shared TypeScript types
│   │
│   └── middleware.ts                  # Clerk auth middleware
│
├── supabase/
│   ├── migrations/                    # SQL migrations
│   └── seed.sql                       # Demo data for development
│
└── tests/
    ├── unit/
    │   ├── forex-utils.test.ts
    │   ├── csv-parser.test.ts
    │   └── prop-firm-rules.test.ts
    └── e2e/
        └── trade-import.test.ts
```

---

## Coding Conventions

### General Rules
- Use TypeScript strict mode. No `any` types.
- Prefer `const` over `let`. Never use `var`.
- Use arrow functions for callbacks, named functions for top-level exports.
- Use early returns to reduce nesting.
- Colocate related code. Tests live next to their source files or in `/tests`.

### React / Next.js
- Default to Server Components. Only add `"use client"` when you need interactivity, hooks, or browser APIs.
- Use `loading.tsx` and `error.tsx` in each route for loading/error states.
- Data fetching in Server Components via direct DB queries (Drizzle), not API routes.
- API routes are for: client-side mutations, webhooks, external integrations.
- Use `next/image` for all images. Use `next/font` for fonts.

### Component Guidelines
- One component per file. File name matches component name in kebab-case.
- Props interface defined above the component, named `{ComponentName}Props`.
- Use shadcn/ui as base, customize via Tailwind classes, not inline styles.
- Extract reusable logic into custom hooks in `/hooks`.

### Database / Drizzle
- Schema defined in `src/db/schema.ts` using Drizzle's PostgreSQL syntax.
- All queries go through functions in `src/db/queries/`. Never write raw SQL in components.
- Use Drizzle's type-safe query builder. Use `.prepare()` for frequently called queries.
- Always use parameterized queries. Never interpolate user input.

### API Routes
- Validate all input with Zod schemas from `src/lib/validations/`.
- Return consistent response shape: `{ data, error, meta }`.
- Use appropriate HTTP status codes.
- Rate limit expensive endpoints via Upstash Redis.

### AI Integration
- NEVER send raw trade data to Claude API. Always pre-aggregate into structured summaries first.
- Use structured JSON output (tool_use) for parseable responses.
- System prompts live in `src/lib/ai/prompts.ts`. Keep them versioned.
- Cache AI responses for identical data inputs (Upstash Redis, 1hr TTL).
- Stream responses for chat interface using `ai` SDK's `streamText`.

### Styling
- Tailwind CSS only. No CSS modules, styled-components, or inline styles.
- Follow `DESIGN.md` for theme and color tokens. If no `DESIGN.md` exists, propose one.
- Mobile-first responsive design. Test at 375px, 768px, 1280px.
- Use `cn()` utility (from shadcn) for conditional class merging.

### Error Handling
- Wrap async operations in try/catch.
- Use `error.tsx` boundary components for route-level errors.
- Log errors to console in development, to PostHog in production.
- Show user-friendly error messages via toast (sonner).

### Git Conventions
- Commits: `type(scope): description` (e.g., `feat(trades): add CSV import`)
- Types: `feat`, `fix`, `refactor`, `style`, `docs`, `test`, `chore`
- Branch naming: `feat/trade-import`, `fix/session-detection`

---

## Key Domain Concepts

### Forex Sessions (UTC)
```
Asian:        00:00 - 08:00 UTC  (Tokyo)
London Open:  07:00 - 09:00 UTC  (overlap with Asian)
London:       08:00 - 16:00 UTC
Overlap:      12:00 - 16:00 UTC  (London + New York)
New York:     13:00 - 21:00 UTC
Off Hours:    21:00 - 00:00 UTC
```

### Pip Calculation
- Standard pairs (EURUSD, GBPUSD, etc.): 4th decimal = 1 pip (0.0001)
- JPY pairs (USDJPY, GBPJPY, etc.): 2nd decimal = 1 pip (0.01)
- Pip value varies by lot size and account currency

### Prop Firm Rules (FTMO Example)
- Max Daily Loss: 5% of initial balance
- Max Total Loss: 10% of initial balance
- Profit Target: 10% (Phase 1), 5% (Phase 2)
- Min Trading Days: 4
- No time limit (30 days for legacy)
- Weekend holding: Allowed
- News trading: Allowed

### Trade Emotions / Psychology Tags
Standard tags: `calm`, `confident`, `fearful`, `fomo`, `revenge`, `bored`, `anxious`, `greedy`, `disciplined`

### Setup Tags
Common forex setups: `breakout`, `pullback`, `trend_follow`, `reversal`, `range_trade`, `news_trade`, `supply_demand`, `fib_retracement`, `order_block`

---

## Environment Variables

```env
# App
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=

# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard

# Stripe
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_STARTER_PRICE_ID=
STRIPE_PRO_PRICE_ID=
STRIPE_ELITE_PRICE_ID=

# Anthropic (AI)
ANTHROPIC_API_KEY=

# Upstash Redis
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Cloudflare R2
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_ENDPOINT=

# Resend
RESEND_API_KEY=

# Inngest
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=

# PostHog
NEXT_PUBLIC_POSTHOG_KEY=
NEXT_PUBLIC_POSTHOG_HOST=
```

---

## MVP Scope (Phase 1)

Build these features first, in this order:

### Sprint 1: Foundation ✅
1. Project scaffolding (Next.js + Tailwind + shadcn)
2. Clerk auth integration
3. Database schema + Drizzle setup
4. Dashboard layout shell (sidebar, header, account switcher)
5. Landing page (Obsidian & Ivory design system)

### Sprint 2: Trade Management + EA Sync ✅
1. Manual trade entry form (with forex-specific fields)
2. EA auto-sync via webhook (`/api/webhooks/ea`) — primary data ingestion
3. API key management for EA authentication
4. Trade list view with filtering/sorting
5. Trade detail page
6. CSV import (MT4/MT5 — fallback method)

### Sprint 3: Analytics ✅
1. Dashboard overview (stat cards, equity curve, session bars, recent trades)
2. Analytics overview (equity curve, session chart, pair breakdown, day heatmap)
3. Session performance breakdown page
4. Currency pair analysis page
5. Calendar view with month navigation + day-of-week bar chart

### Sprint 4: Prop Firm + Launch (Next)
1. Prop firm account setup (with FTMO/MFF presets)
2. Compliance dashboard (gauges, progress bars)
3. Risk alert system (in-app + email)
4. Stripe integration + pricing page
5. Onboarding flow

---

## Design

Design tokens, theme, typography, and spacing are defined in a separate file:
→ **`DESIGN.md`** (in project root)

Claude Code should read `DESIGN.md` before building any UI components. If `DESIGN.md` does not exist yet, ask the user for design direction before proceeding.

When a `DESIGN.md` is present, follow it strictly for all visual decisions (colors, fonts, spacing, border-radius, etc.). When it is absent, use the **frontend-design skill** and your own judgment to create a distinctive, high-quality design — then propose a `DESIGN.md` for the user to approve.


---

## Common Commands

```bash
# Development
npm run dev                    # Start dev server
npm run db:generate            # Generate Drizzle migrations
npm run db:migrate             # Run migrations
npm run db:seed                # Seed demo data
npm run db:studio              # Open Drizzle Studio

# Testing
npm run test                   # Run unit tests
npm run test:e2e               # Run E2E tests

# Build
npm run build                  # Production build
npm run lint                   # ESLint
npm run typecheck              # TypeScript check
```

---

## Important Notes for Claude Code

1. **Always check existing code before creating new files.** Don't duplicate functionality.
2. **Follow the file structure above.** Don't create files outside the defined structure unless explicitly asked.
3. **Design follows DESIGN.md.** If it exists, follow it for all visual decisions. If not, use the frontend-design skill and propose one.
4. **Forex-first thinking.** Every analytics feature should consider forex-specific nuances (sessions, pips, lot sizes, JPY pairs, swap).
5. **Prop firm compliance is safety-critical.** Users lose real money ($100-500+) if rules are violated. Triple-check compliance calculations.
6. **AI calls are expensive.** Always pre-aggregate data, cache results, and batch where possible.
7. **Mobile responsive is required.** Every component must work at 375px width.
8. **Use the established patterns.** If a similar component exists, follow its pattern for consistency.
