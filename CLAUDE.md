# CLAUDE.md — Noktis Project Instructions

## Project Overview

Noktis is a forex-first AI trading coach and journal platform for prop firm and retail forex traders. It differentiates from generic trading journals (TraderSync, Edgewonk, Tradervue) by focusing exclusively on forex-specific analytics, prop firm compliance tracking, and proactive AI coaching.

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
| Cache | Upstash Redis | Rate limiting, alert dedup, AI response cache |
| Scheduled Jobs | Vercel Cron | Market alerts (`/api/cron/market-alerts`) |
| AI | Anthropic Claude (via AI SDK + `@anthropic-ai/sdk`) | Trade analysis, chat, pattern detection, dashboard intel |
| Email | Resend | Compliance alerts, transactional emails |
| Charts | Recharts (standard) + D3 (custom heatmaps) | |
| State | Zustand + TanStack Query v5 | Zustand for UI state, TanStack for server state |
| Hosting | Vercel | Edge middleware for auth, ISR for marketing pages |
| Validation | Zod v4 | Shared schemas in `src/lib/validations/` |

---

## Project Structure

```
noktis/
├── CLAUDE.md                          # This file
├── DESIGN.md                          # Design tokens, theme, typography
├── .env.local                         # Local env vars (never commit)
├── next.config.ts
├── drizzle.config.ts
├── tsconfig.json
├── package.json
│
├── public/
│
├── src/
│   ├── app/                           # Next.js App Router
│   │   ├── (marketing)/               # Public pages
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx               # Landing page
│   │   │   └── pricing/page.tsx
│   │   │
│   │   ├── (auth)/                    # Auth pages
│   │   │   ├── layout.tsx
│   │   │   ├── sign-in/[[...sign-in]]/page.tsx
│   │   │   └── sign-up/[[...sign-up]]/page.tsx
│   │   │
│   │   ├── (onboarding)/              # Onboarding flow
│   │   │   ├── layout.tsx
│   │   │   └── onboarding/page.tsx
│   │   │
│   │   ├── (dashboard)/               # Protected app (requires auth)
│   │   │   ├── layout.tsx             # Dashboard shell (sidebar + header)
│   │   │   ├── error.tsx
│   │   │   ├── dashboard/page.tsx     # Main overview
│   │   │   ├── trades/
│   │   │   │   ├── page.tsx           # Trade list with filtering/sorting
│   │   │   │   ├── [id]/page.tsx      # Trade detail
│   │   │   │   └── import/page.tsx    # CSV import (placeholder, not wired up)
│   │   │   ├── accounts/
│   │   │   │   ├── page.tsx           # Account list
│   │   │   │   └── [id]/page.tsx      # Account detail + prop firm rules
│   │   │   ├── analytics/
│   │   │   │   ├── page.tsx           # Full analytics dashboard
│   │   │   │   ├── sessions/page.tsx  # Session breakdown
│   │   │   │   ├── pairs/page.tsx     # Currency pair analysis
│   │   │   │   └── calendar/page.tsx  # Calendar heatmap + day-of-week chart
│   │   │   ├── prop-firm/
│   │   │   │   └── page.tsx           # Prop firm compliance dashboard
│   │   │   ├── ai-coach/
│   │   │   │   ├── page.tsx           # AI insights feed
│   │   │   │   ├── insights-list.tsx
│   │   │   │   └── chat/page.tsx      # AI chat interface
│   │   │   ├── journal/
│   │   │   │   └── page.tsx           # Daily journal entries
│   │   │   └── settings/
│   │   │       ├── page.tsx           # General settings (preferences)
│   │   │       ├── accounts/page.tsx  # Account management
│   │   │       ├── billing/page.tsx   # Stripe portal
│   │   │       └── ea-sync/page.tsx   # EA API key management
│   │   │
│   │   ├── api/                       # API Routes
│   │   │   ├── accounts/
│   │   │   │   ├── route.ts           # CRUD accounts
│   │   │   │   └── [id]/route.ts
│   │   │   ├── trades/
│   │   │   │   ├── route.ts           # CRUD trades
│   │   │   │   └── [id]/route.ts
│   │   │   ├── ai/
│   │   │   │   ├── chat/route.ts      # AI chat (streaming)
│   │   │   │   ├── chat/suggestions/route.ts
│   │   │   │   ├── dashboard-intel/route.ts
│   │   │   │   └── insights/route.ts  # Get/generate AI insights
│   │   │   ├── alerts/[id]/route.ts   # Dismiss/read alerts
│   │   │   ├── api-keys/
│   │   │   │   ├── route.ts           # EA API key management
│   │   │   │   └── [id]/route.ts
│   │   │   ├── billing/portal/route.ts
│   │   │   ├── checkout/route.ts      # Stripe checkout session
│   │   │   ├── compliance/route.ts    # Compliance data endpoint
│   │   │   ├── cron/market-alerts/route.ts  # Vercel Cron: daily market alerts
│   │   │   ├── journal/route.ts
│   │   │   ├── onboarding/
│   │   │   │   ├── preferences/route.ts
│   │   │   │   └── complete/route.ts
│   │   │   ├── settings/
│   │   │   │   ├── account/route.ts
│   │   │   │   └── preferences/route.ts
│   │   │   └── webhooks/
│   │   │       ├── clerk/route.ts     # Clerk user sync
│   │   │       ├── ea/route.ts        # EA trade sync (primary ingestion)
│   │   │       └── stripe/route.ts    # Stripe payment events
│   │   │
│   │   ├── layout.tsx                 # Root layout
│   │   ├── globals.css                # Tailwind + custom design tokens
│   │   ├── error.tsx                  # Root error boundary
│   │   ├── global-error.tsx           # Global error boundary
│   │   ├── loading.tsx                # Root loading fallback
│   │   └── not-found.tsx              # Custom 404
│   │
│   ├── components/
│   │   ├── ui/                        # shadcn/ui primitives
│   │   ├── dashboard/
│   │   │   ├── sidebar.tsx
│   │   │   ├── header.tsx
│   │   │   ├── stat-card.tsx
│   │   │   ├── account-switcher.tsx
│   │   │   ├── account-summary-strip.tsx
│   │   │   ├── ai-intel-card.tsx
│   │   │   ├── ai-nudge-card.tsx
│   │   │   ├── compliance-alert-banner.tsx
│   │   │   ├── journal-prompt-card.tsx
│   │   │   ├── open-positions-card.tsx
│   │   │   ├── session-timeline.tsx
│   │   │   └── trading-performance-card.tsx
│   │   ├── trades/
│   │   │   ├── trade-table.tsx
│   │   │   ├── trade-filters.tsx
│   │   │   ├── trade-detail-cards.tsx
│   │   │   └── delete-trade-button.tsx
│   │   ├── accounts/
│   │   │   ├── account-card.tsx
│   │   │   ├── account-info-card.tsx
│   │   │   ├── create-account-dialog.tsx
│   │   │   ├── delete-account-button.tsx
│   │   │   └── prop-rules-card.tsx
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
│   │   │   ├── compliance-status-badge.tsx
│   │   │   ├── compliance-alert-timeline.tsx
│   │   │   └── prop-firm-account-selector.tsx
│   │   ├── ai/
│   │   │   ├── insight-card.tsx
│   │   │   ├── insights-actions.tsx
│   │   │   ├── chat-interface.tsx
│   │   │   ├── markdown-message.tsx
│   │   │   └── tool-invocation-indicator.tsx
│   │   ├── journal/
│   │   │   ├── journal-calendar.tsx
│   │   │   ├── journal-entries-list.tsx
│   │   │   ├── journal-entry-dialog.tsx
│   │   │   └── mood-icons.tsx
│   │   ├── onboarding/
│   │   │   └── onboarding-wizard.tsx  # 4-step onboarding flow
│   │   ├── settings/
│   │   │   ├── account-list.tsx
│   │   │   ├── delete-account-dialog.tsx
│   │   │   ├── ea-sync-panel.tsx
│   │   │   └── preferences-form.tsx
│   │   ├── marketing/
│   │   │   ├── hero.tsx
│   │   │   ├── features.tsx
│   │   │   └── pricing-table.tsx
│   │   ├── providers/
│   │   │   └── query-provider.tsx     # TanStack Query provider
│   │   └── theme-toggle.tsx
│   │
│   ├── db/
│   │   ├── schema.ts                  # Drizzle schema (all tables)
│   │   ├── index.ts                   # DB client singleton
│   │   ├── seed.ts                    # Demo data seeder
│   │   └── queries/
│   │       ├── trades.ts
│   │       ├── accounts.ts
│   │       ├── analytics.ts
│   │       ├── insights.ts
│   │       ├── api-keys.ts
│   │       ├── journal.ts
│   │       ├── market-alerts.ts
│   │       ├── subscriptions.ts
│   │       └── users.ts
│   │
│   ├── lib/
│   │   ├── validations/               # Zod schemas
│   │   │   ├── trade.ts
│   │   │   ├── account.ts
│   │   │   ├── prop-firm.ts
│   │   │   ├── ea-trade.ts
│   │   │   ├── ai.ts
│   │   │   ├── journal.ts
│   │   │   └── onboarding.ts
│   │   ├── utils/
│   │   │   ├── forex.ts               # Pip calc, session detection, pair utils
│   │   │   ├── analytics.ts           # Trade stats, equity curve, session/pair/calendar
│   │   │   ├── prop-firm-rules.ts     # Compliance engine + prop firm presets
│   │   │   ├── compliance.ts          # Account compliance computation
│   │   │   ├── compliance-email.ts    # Compliance alert email delivery
│   │   │   ├── trade-enrichment.ts    # Enrich raw EA trades for DB insertion
│   │   │   ├── csv-parser.ts          # MT4 CSV parser (fallback, not wired up)
│   │   │   └── date-range.ts          # Date range utilities
│   │   ├── ai/
│   │   │   ├── client.ts              # Anthropic SDK setup
│   │   │   ├── prompts.ts             # System prompts for different AI tasks
│   │   │   ├── insights-generator.ts  # Generate insights from trade data
│   │   │   ├── chat-handler.ts        # Handle AI chat with trade context
│   │   │   ├── chat-tools.ts          # Tool definitions for AI chat
│   │   │   ├── build-trading-context.ts  # Build context for AI from trade data
│   │   │   └── dashboard-intel.ts     # AI-powered dashboard intelligence
│   │   ├── market/                    # Market data utilities
│   │   │   ├── alert-generator.ts
│   │   │   ├── calendar.ts
│   │   │   ├── market-context.ts
│   │   │   ├── prices.ts
│   │   │   └── types.ts
│   │   ├── chart-config.ts            # Recharts theme colors + axis/tooltip styles
│   │   ├── stripe.ts                  # Stripe client setup
│   │   ├── resend.ts                  # Email helpers
│   │   ├── redis.ts                   # Upstash Redis client
│   │   ├── api-keys.ts               # API key hashing utilities
│   │   ├── env.ts                     # Environment variable validation
│   │   └── utils.ts                   # cn() utility
│   │
│   ├── hooks/
│   │   ├── use-ai-chat.ts
│   │   ├── use-dashboard-intel.ts
│   │   └── use-insights.ts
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
└── (no test infrastructure yet)
```

---

## Coding Conventions

### General Rules
- Use TypeScript strict mode. No `any` types.
- Prefer `const` over `let`. Never use `var`.
- Use arrow functions for callbacks, named functions for top-level exports.
- Use early returns to reduce nesting.
- Colocate related code.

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
- Auth pattern: `auth()` -> `clerkId` -> `db.query.users.findFirst(where: eq(users.clerkId, clerkId))`
- Validate all input with Zod schemas from `src/lib/validations/`.
- Return consistent response shape: `{ data, error, meta }`.
- Use appropriate HTTP status codes.
- Rate limit expensive endpoints via Upstash Redis.

### AI Integration
- Using AI SDK v6 (`ai` + `@ai-sdk/react` + `@ai-sdk/anthropic`).
- `useChat` uses `transport` option (e.g. `TextStreamChatTransport`) instead of `api` prop.
- Messages use `parts` array (with `{ type: "text", text: "..." }`) instead of `content` string.
- NEVER send raw trade data to Claude API. Always pre-aggregate into structured summaries first.
- System prompts live in `src/lib/ai/prompts.ts`. Keep them versioned.
- Cache AI responses for identical data inputs (Upstash Redis, 1hr TTL).
- Stream responses for chat interface using `ai` SDK's `streamText`.

### Styling
- Tailwind CSS only. No CSS modules, styled-components, or inline styles.
- Follow `DESIGN.md` for theme and color tokens.
- Mobile-first responsive design. Test at 375px, 768px, 1280px.
- Use `cn()` utility (from shadcn) for conditional class merging.

### Error Handling
- Wrap async operations in try/catch.
- Use `error.tsx` boundary components for route-level errors.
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

# Resend
RESEND_API_KEY=
```

---

## What's Built (MVP Complete)

All core MVP features are implemented:

- **Foundation**: Next.js 16 + Tailwind v4 + shadcn/ui, Clerk auth, Drizzle + Supabase, dashboard shell, landing page
- **Trade Management**: Manual trade entry, EA auto-sync via webhook (primary ingestion), API key management, trade list with filters, trade detail pages
- **Analytics**: Dashboard overview with stat cards + equity curve + session bars, full analytics page, session/pair/calendar breakdown pages, D3 heatmap
- **Prop Firm Compliance**: Account setup with FTMO/MFF/TFT/E8/FundedNext presets, compliance dashboard with SVG gauges, risk alert system (in-app + email), real-time compliance checks on EA sync
- **AI Coach**: AI insights feed with generation, streaming chat with trade context + tools, dashboard intelligence, chat suggestions
- **Journal**: Daily journal entries with mood tracking, calendar view
- **Payments**: Stripe checkout + customer portal + webhooks, 4-tier pricing page
- **Onboarding**: 4-step wizard (preferences, account setup, EA config, complete)
- **Market Data**: Daily market alerts via Vercel Cron
- **Stability**: Error boundaries at root/dashboard/marketing levels, loading skeletons, env validation, custom 404

### Not yet wired up
- CSV import page (`trades/import/page.tsx`) — parser exists but UI is a placeholder
- No test infrastructure (unit or e2e)

---

## Design

Design tokens, theme, typography, and spacing are defined in a separate file:
-> **`DESIGN.md`** (in project root)

Claude Code should read `DESIGN.md` before building any UI components. Follow it strictly for all visual decisions (colors, fonts, spacing, border-radius, etc.).

---

## Common Commands

```bash
# Development
npm run dev                    # Start dev server
npm run db:generate            # Generate Drizzle migrations
npm run db:migrate             # Run migrations
npm run db:push                # Push schema directly (dev shortcut)
npm run db:seed                # Seed demo data
npm run db:studio              # Open Drizzle Studio

# Build & Lint
npm run build                  # Production build
npm run lint                   # ESLint
npm run typecheck              # TypeScript check (tsc --noEmit)
```

---

## Important Notes for Claude Code

1. **Always check existing code before creating new files.** Don't duplicate functionality.
2. **Follow the file structure above.** Don't create files outside the defined structure unless explicitly asked.
3. **Design follows DESIGN.md.** Follow it for all visual decisions.
4. **Forex-first thinking.** Every analytics feature should consider forex-specific nuances (sessions, pips, lot sizes, JPY pairs, swap).
5. **Prop firm compliance is safety-critical.** Users lose real money ($100-500+) if rules are violated. Triple-check compliance calculations.
6. **AI calls are expensive.** Always pre-aggregate data, cache results, and batch where possible.
7. **Mobile responsive is required.** Every component must work at 375px width.
8. **Use the established patterns.** If a similar component exists, follow its pattern for consistency.
