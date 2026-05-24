# Tipoff — CLAUDE.md

> **The OS for grassroots basketball.** Run a league or a tournament from your phone.
>
> The real competition isn't SportsEngine. It's Excel + Venmo + GroupMe + paper scorebooks.
> Beat the spreadsheet — you win.

---

## Project Context

### Team & Decision-Making
I am a solo developer. All decisions should optimize for:
- **Simplicity over scalability** — choose the simpler solution now
- **Low maintenance overhead** — avoid solutions that require a team to operate
- **Fast iteration** — prefer conventions over configuration
- **Defer complexity** — flag when something *could* scale, but don't build it yet

### Architecture Principles
- Avoid microservices; monolith-first
- No abstractions unless used 3+ times
- Prefer managed services (so I don't ops things myself)
- Comment non-obvious decisions so future-me understands

### When Suggesting Solutions
- Always give the solo-dev-appropriate option first
- If a "team scale" version exists, mention it briefly at the end as a future path
- Don't suggest processes that require coordination (code review workflows, etc.)

---

## Branch Strategy

`main` = production. Vercel auto-deploys on every merge.
Everything else is a short-lived feature branch.

```bash
# Start any new piece of work
git checkout -b feat/scorekeeper-handoff

# Ship it
git add .
git commit -m "feat: scorekeeper QR + PIN handoff"
git push origin feat/scorekeeper-handoff
# → Vercel builds a preview URL automatically

# Merge to prod when ready
git checkout main
git merge feat/scorekeeper-handoff --squash
git commit -m "feat: scorekeeper QR + PIN handoff"
git push origin main
# → Vercel deploys to gettipoff.vercel.app
```

**Branch naming:**
| Prefix | Use for |
|--------|---------|
| `feat/` | New features |
| `fix/` | Bug fixes |
| `chore/` | Deps, config, tooling |
| `design/` | UI-only changes |

No PRs required. Squash merge keeps `main` history clean.

---

## Quick Start

```bash
npm install
cp .env.local.example .env.local   # fill in the keys below
npm run dev                        # http://localhost:3000
```

To apply the database schema to a local Supabase project:
```bash
supabase start
supabase db push   # runs supabase/migrations/001_initial_schema.sql
```

---

## Tech Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Frontend/Fullstack | **Next.js 14+ (App Router)** | SSR for public pages; PWA via `next-pwa` |
| Database | **Supabase (Postgres)** | Auth, realtime subscriptions, RLS, storage |
| Auth | **Supabase Auth** | Magic link + Google/Apple OAuth |
| Payments | **Stripe Connect Standard** | Money flows directly to director's account |
| Email | **Resend** | Transactional — game reminders, confirmations |
| SMS | **Twilio** | Game-day reminders, scorekeeper link delivery |
| AI (recaps) | **Anthropic Claude API** | `claude-sonnet-4-6` for game recap generation |
| AI (OCR) | **Anthropic Claude Vision** | Scorebook photo → structured stats |
| Storage | **Supabase Storage** | Scorebook photos, logos, share graphics |
| Realtime | **Supabase Realtime** | Live game updates, bracket progression |
| Hosting | **Vercel** | Push to `main` → auto-deploy |
| Analytics | **PostHog** | Product analytics + session replay |
| Error tracking | **Sentry** | Crash reports |

---

## Environment Variables

| Variable | Source |
|----------|--------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API (secret — server only) |
| `NEXT_PUBLIC_APP_URL` | `https://gettipoff.vercel.app` (prod) or `http://localhost:3000` (local) |
| `STRIPE_SECRET_KEY` | Stripe dashboard |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe dashboard |
| `STRIPE_WEBHOOK_SECRET` | Stripe → Webhooks |
| `STRIPE_PRO_PRICE_ID` | Stripe → Products ($49/mo Pro plan) |
| `ANTHROPIC_API_KEY` | console.anthropic.com |
| `TWILIO_ACCOUNT_SID` | Twilio dashboard |
| `TWILIO_AUTH_TOKEN` | Twilio dashboard |
| `TWILIO_FROM_NUMBER` | Twilio phone number |
| `RESEND_API_KEY` | resend.com |

---

## Project Structure

```
src/
├── app/
│   ├── (public)/              # SSR, no auth — public league/tournament pages
│   │   ├── layout.tsx         # Public nav (Tipoff mark + Log in) + footer
│   │   ├── [orgSlug]/[leagueSlug]/
│   │   │   ├── page.tsx       # League page: schedule, standings, teams grid
│   │   │   ├── games/[gameId]/page.tsx   # Game detail: score hero, quarter scores, recap, box score
│   │   │   └── teams/[teamId]/page.tsx   # Team page: record, roster table, upcoming + recent games
│   │   └── players/[playerId]/page.tsx   # Player profile: career stats, shooting splits, recent games
│   ├── dashboard/             # Authenticated director dashboard
│   │   ├── _components/       # Shared server components (event-list.tsx)
│   │   ├── leagues/           # Season leagues list + detail pages
│   │   ├── tournaments/       # Tournament list page
│   │   ├── games/             # Cross-league schedule
│   │   ├── teams/             # All teams across org
│   │   ├── stats/             # Scoring leaders
│   │   ├── revenue/           # Revenue breakdown
│   │   └── settings/          # Account + org settings
│   ├── scorekeeper/           # Live entry UI — tokenized URL, no login required
│   │   ├── page.tsx           # PIN entry page
│   │   └── [token]/
│   │       ├── page.tsx       # Server wrapper: validates token, loads rosters
│   │       └── scorekeeper-ui.tsx  # Live scoring client component
│   ├── login/                 # Supabase Auth — magic link + Google OAuth
│   ├── signup/
│   ├── api/
│   │   ├── auth/callback/     # Supabase OAuth callback
│   │   ├── waitlist/          # POST — email capture for waitlist
│   │   ├── webhooks/stripe/   # Stripe webhook handler
│   │   ├── recap/generate/    # AI recap generation
│   │   ├── scorebook/extract/ # Claude Vision OCR
│   │   ├── games/[gameId]/
│   │   │   ├── events/        # POST/DELETE game events (token auth)
│   │   │   ├── status/        # PATCH game status (start/next_quarter/end)
│   │   │   └── token/         # POST regenerate scorekeeper token + PIN
│   │   └── scorekeeper/
│   │       └── lookup/        # POST lookup game by 6-digit PIN
│   ├── layout.tsx             # Fonts (Bebas Neue, Inter, JetBrains Mono), metadata
│   └── page.tsx               # Public landing page
├── components/
│   ├── ui/                    # Primitives: Button, Input, Card, Badge
│   ├── dashboard/             # Nav, Sidebar
│   └── providers.tsx          # ThemeProvider (next-themes) — wraps app layout
├── lib/
│   ├── supabase/
│   │   ├── client.ts          # Browser client (Client Components)
│   │   ├── server.ts          # Server client (Server Components, Route Handlers)
│   │   └── middleware.ts      # Session refresh helper
│   ├── stripe/index.ts        # Fee calc, Checkout, Connect, Pro subscription
│   ├── ai/index.ts            # Claude recap + OCR helpers
│   ├── scheduling/            # Round-robin generator
│   ├── brackets/              # Tournament bracket logic
│   └── utils/
│       ├── cn.ts              # Tailwind class merge
│       └── format.ts          # formatDollars, formatGameDateTime
└── types/
    └── database.ts            # Hand-maintained TS types + Supabase Database generic

supabase/
└── migrations/
    ├── 001_initial_schema.sql # Full schema — run once per environment
    └── 002_scorekeeper_pin.sql # Adds scorekeeper_link_pin column + backfill

scripts/
└── seed-demo.sql              # Demo data: South Side Hoops org, spring league, 8 teams, 40 players,
                               # 11 games (5 final w/ box scores + AI recaps, 1 live in-progress, 5 upcoming)
                               # Run in Supabase dashboard SQL editor

middleware.ts                  # Supabase session refresh on every request
```

---

## Domain Model

```
organizations
  └── leagues (league_type = 'season' | 'tournament')
        ├── divisions  ("Men's Open", "Women's", "U-18", "Default")
        │     └── teams
        │           └── team_members ←── players (career entities, persist across leagues)
        ├── venues
        ├── games
        │     ├── game_events  ← ALL stats live here (event-sourced)
        │     └── game_recaps  ← AI-generated content
        └── registrations  ← Stripe payment records

memberships  (user roles per org/league/team)
waitlist     (email capture for landing page)
notifications (outbox for email/SMS)
scorebook_uploads (photo OCR queue)
```

**Key architectural insight:** Leagues and tournaments share one data model. A tournament is
`league_type = 'tournament'` with `format = 'single_elim'` (or `double_elim`, `pool_to_bracket`).
Bracket structure lives in `games` via `tournament_round`, `bracket_position`, `feeds_into_game_id`.
One codebase, two front doors.

---

## Database Migration Notes

**Migration file:** `supabase/migrations/001_initial_schema.sql`

Table creation order matters — forward references will fail:
1. `organizations`
2. `leagues` (refs organizations)
3. `divisions` (refs leagues)
4. `teams` (refs divisions)
5. `memberships` (refs organizations + leagues + teams — must come after all three)
6. `players`
7. `team_members` (refs teams + players)
8. `venues`
9. `games`
10. `game_events`
11. `registrations`, `game_recaps`, `scorebook_uploads`, `notifications`, `waitlist`

---

## Stats Architecture (Event-Sourced)

All stats derive from `game_events`. **Never store computed stats directly on players or teams.**

```
INSERT game_event (event_type='made_3', player_id, game_id, quarter, clock_seconds)
  → trigger fires → updates games.home_score / away_score + quarter columns

Box score    = aggregate query over game_events WHERE game_id = ?
Career stats = materialized view player_career_stats (refresh nightly)
Undo         = DELETE last event by id
```

Event types: `made_2`, `made_3`, `made_ft`, `missed_*`, `assist`, `rebound_off`, `rebound_def`,
`steal`, `block`, `turnover`, `foul_personal/technical/flagrant`, `substitution_in/out`,
`timeout`, `quarter_start`, `quarter_end`, `jump_ball`

---

## Platform Fee Structure

```ts
// lib/stripe/index.ts — calculatePlatformFee()

Community tier:  2% + $0.50 per registration  (church leagues, free programs)
Standard tier:   4% + $0.50 per registration  (default — most rec leagues, AAU)
Premium tier:    5% + $1.00 per registration  (showcases, pro-am, high-end AAU)

Tournaments:     5% of entry fee, capped at $999 per event

Pro subscription: $49/mo — unlimited AI recaps, OCR, custom branding, reduced fees

Free tier:       1 active league or tournament, unlimited players, no payment collection
                 → upgrade trigger is growth (more simultaneous leagues) or payments
```

Money flows directly to the director's Stripe Connect account.
Tipoff takes `application_fee_amount` on the PaymentIntent — we never hold funds.

---

## Scorekeeper Handoff System

Scorekeepers join via a tokenized URL — **no account, no app download required.**

```
games.scorekeeper_link_token  →  /scorekeeper/[token]
games.scorekeeper_link_pin    →  6-digit fallback at /scorekeeper
```

Two live entry paths (SMS deferred post-tournament):
1. **QR code** — director opens handoff page, volunteer scans with phone camera
2. **PIN** — director reads 6 digits aloud, scorekeeper types at `/scorekeeper`

Token lifecycle:
- Opens **30 minutes before** `scheduled_at`
- Expires **1 hour after** `scheduled_at` (if game never started)
- Always accessible once `status = 'in_progress'` — never locks out mid-game
- `status = 'final'` → read-only expired screen

Directors can revoke/regenerate token at any time from the handoff page.
`/scorekeeper` is excluded from auth middleware — the token IS the credential.

---

## Supabase Client Usage Pattern

```ts
// Server Components, Route Handlers, Server Actions
import { createClient } from '@/lib/supabase/server'
const supabase = await createClient()

// Client Components
import { createClient } from '@/lib/supabase/client'
const supabase = createClient()

// Bypass RLS (admin operations — use sparingly, server-only)
import { createAdminClient } from '@/lib/supabase/server'
const supabase = createAdminClient()
```

---

## RLS Policy Summary

| Table | Public read? | Who can write? |
|-------|-------------|----------------|
| `organizations` | ✅ | Owner only |
| `leagues` | ✅ if `is_public` | Director (org owner) |
| `teams` | ✅ | Director or team manager |
| `players` | ✅ | The player themselves |
| `games` | ✅ if league is public | Director |
| `game_events` | ✅ if league is public | Scorekeeper or director |
| `registrations` | Own rows only | User inserts their own |
| `waitlist` | — | Anyone (INSERT only) |

---

## Styling / Design System

| Token | Dark value | Light value | Used for |
|-------|-----------|-------------|---------|
| `accent` / `#ff4d2e` | — | — | CTAs, live indicators, key numbers (fixed) |
| `gold` / `#fbbf24` | — | — | Revenue, awards, highlights (fixed) |
| `bg` | `10 10 10` (near-black) | `248 249 250` | Page background |
| `surface` | `20 20 20` | `255 255 255` | Card backgrounds |
| `surface-2` | `30 30 30` | `241 243 245` | Input backgrounds, hover states |
| `text` | `255 255 255` | `17 24 39` | Body text |
| `text-secondary` | `160 160 160` | `75 85 99` | Secondary labels |
| `text-muted` | `107 107 107` | `156 163 175` | Placeholders, captions |
| `font-display` | Bebas Neue | | Headlines, scores, stat numbers |
| `font-sans` | Inter | | Body copy, UI labels |
| `font-mono` | JetBrains Mono | | PIN codes, token strings, stats tables |

**Light/dark mode:** `next-themes` adds `.light` or `.dark` to `<html>`. CSS variables use space-separated RGB channels (e.g., `--color-bg: 10 10 10`) so Tailwind opacity modifiers work: `bg-bg/50` → `rgb(var(--color-bg) / 0.5)`. Accent and gold stay as hex — they don't need opacity variants.

CSS component classes live in `src/app/globals.css`:
`.btn`, `.btn-primary`, `.btn-secondary`, `.card`, `.card-hover`, `.badge`, `.badge-accent`,
`.input`, `.live-dot`, `.section-eyebrow`, `.skeleton`, `.text-gradient`

Mobile-first everywhere. Minimum touch target: `44px` (`min-h-touch`).

---

## AI Pipeline

### Game Recaps (`lib/ai/index.ts`)
1. Game → `status = 'final'`
2. Edge function queries box score + game events
3. Structured prompt → `claude-sonnet-4-6`
4. Returns `{ headline, subhead, body, star_player_id }`
5. Saved to `game_recaps`, marked `published = false`
6. Director reviews → publish

Cost: ~$0.02/recap with Sonnet.

### Scorebook OCR
1. Photo uploaded → Supabase Storage
2. Claude Vision API + structured extraction prompt
3. Returns player-by-player stats + confidence scores
4. Fields below 80% confidence flagged for human review
5. Director confirms → events written to `game_events`

Cost: ~$0.05–0.10/scorebook.

---

## Monetization Summary

| Stream | Model |
|--------|-------|
| Platform fees | % of every registration — primary revenue |
| Tournament fees | 5% of entry, capped $999/event |
| Pro subscription | $49/mo — AI, OCR, branding, reduced fees |
| Free tier | 1 league, 20 players — demo only |

**Year 1 target:** 100 paying directors, ~$70K platform fee revenue.
**Year 3 target:** 1,200 directors, ~$1.4M ARR. See `business-plan.md`.

---

## Current Status & Build Order

**Status:** Early beta. Chicago beachhead. Building toward first 30 paying directors.

**What's been shipped:**
- Auth flow: signup → email confirm → `/api/auth/callback` → `/dashboard` (fixed callback URL bug)
- Free tier policy: 1 active league/tournament, unlimited players, no payment collection
  (upgrade trigger = wanting more simultaneous leagues OR payment collection)
- Landing page: AAU added as third stream (hero, problem section, FAQ, CTA)
- Landing page: "Scheduling Overload" replaces old aggressive copy; "See how it works" CTA
- Beta confirmation page at `/dashboard/onboarding` — holding page while onboarding is manual
- Brand assets: all hardcoded text logos replaced with SVGs from `public/brand/`
  - `tipoff-mark.svg` — landing page nav + footer, beta confirmation page
  - `tipoff-lockup-dark.svg` — login, signup, dashboard nav
- Hook: `.claude/settings.json` reminds Claude to update CLAUDE.md before every git commit
- Landing page: three-audience reframe — hero speaks to directors, players, and parents; new "For Players & Parents"
  split section with player career profile mock and parent live score mock; AI recap section reframed around
  the player as protagonist (not director); player/parent FAQ entries added; testimonials removed;
  em dashes cleaned up to conservative use only
- **Public league pages** (fan-facing, fully functional, demo-ready):
  - `/(public)/layout.tsx` — sticky nav + "Powered by Tipoff" footer
  - `/(public)/[orgSlug]/[leagueSlug]/page.tsx` — schedule (day/date callout), Live Now section, standings, league leaders, teams grid
  - `/(public)/[orgSlug]/[leagueSlug]/games/[gameId]/page.tsx` — score hero, quarter scores, game leaders, box score; box score + leaders shown for both `final` and `in_progress`
  - `/(public)/[orgSlug]/[leagueSlug]/teams/[teamId]/page.tsx` — record, PPG/OPP PPG/DIFF stats bar, roster (PPG/RPG/APG), game history
  - `/(public)/players/[playerId]/page.tsx` — career stats (PPG/RPG/APG/SPG), shooting splits, per-game stat lines in recent games history
- **Demo seed data** (`scripts/seed-demo.sql`) — South Side Hoops org, Men's Spring League 2026, 8 teams, 40 players; 11 games: 5 final with full box scores + AI recap articles, 1 live in-progress (Q3, tied), 5 upcoming; run in Supabase SQL editor
- **Creation wizard** (`/create`) — 3-step self-serve flow: type picker (league vs tournament) → details (name, org name for new users, dates, format) → game settings (periods, length, stat level). Creates org (if none exists), league, and default division. Redirects to `/dashboard/leagues/[id]`.
- **League detail page** (`/dashboard/leagues/[id]`) — post-creation landing: public URL copy/open, quick action cards (CSV import, add team, schedule games), teams + schedule sections with contextual empty states, game settings summary.
- **CSV bulk import** (`/dashboard/leagues/[id]/teams/import`) — drag-and-drop CSV upload, client-side parse + preview table (grouped by team, remove players/teams before import), flexible column names, downloadable template, POST `/api/leagues/[id]/import`.
- **Director management pages** (all scoped to the logged-in director's org only):
  - `/dashboard/leagues` — all leagues list with type badges, dates, team counts
  - `/dashboard/games` — cross-league schedule grouped by league
  - `/dashboard/teams` — all teams across leagues, player counts, W-L; Import CSV + Add team per league
  - `/dashboard/stats` — scoring leaders from `player_career_stats` view, scoped to org's players
  - `/dashboard/revenue` — gross/fees/net summary + per-league breakdown; Stripe Connect CTA (coming soon)
  - `/dashboard/settings` — account info, org name/slug, coming-soon list
  - `/dashboard/leagues/[id]/teams` — league-scoped teams table
  - `/dashboard/leagues/[id]/games` — schedule view grouped by date; scorekeeper link per game (stub)
  - `/dashboard/leagues/[id]/games/new` — quick-add form; date/court carry over between games
  - `/dashboard/leagues/[id]/teams/new` — add single team; "Add + another" keeps form open
  - `/dashboard/leagues/[id]/settings` — edit name/dates/visibility; format is read-only post-creation
  - `/dashboard/leagues/[id]/games/[gameId]/scorekeeper` — stub, labeled "Coming June 26"
- `types/database.ts`: added `Relationships: []` to all table definitions to satisfy `@supabase/supabase-js` v2.45's `GenericTable` constraint. Query results still need explicit type casts (e.g., `as League | null`) — same pattern used throughout the codebase.
- **Scorekeeper handoff** (`/dashboard/leagues/[id]/games/[gameId]/scorekeeper`):
  - Director page shows QR code (via `api.qrserver.com`), 6-digit PIN, copy link, open in tab, regenerate
  - QR code links to `${NEXT_PUBLIC_APP_URL}/scorekeeper/[token]` — env var must be set in Vercel
  - `supabase/migrations/002_scorekeeper_pin.sql` — adds `scorekeeper_link_pin` column, backfills existing games
- **Live scoring UI** (`/scorekeeper/[token]`):
  - Server wrapper enforces time window (30 min before tip / 1 hour after); always open if `in_progress`
  - `ScorekeeperUI` client component: sticky score bar, quarter scores, team tabs, player grid
  - Scoring buttons (2 PTS, 3 PTS, FREE THROW), stat buttons (OFF REB, DEF REB, ASSIST, STEAL, BLOCK, TOV, FOUL)
  - Undo last action, quarter controls (End Q1–Q4), Start Game / End Game
  - Supabase Realtime subscription on `games` table — score bar updates live without refresh
  - All API routes (`/api/games/[gameId]/events`, `/api/games/[gameId]/status`) validate token server-side via admin client — no login required
- **PIN lookup** (`/scorekeeper`): custom numpad, calls `/api/scorekeeper/lookup`, redirects to `/scorekeeper/[token]`
- **Dashboard wiring**: game rows link to scorekeeper or public game page (by status); team names link to public team page; dashboard overview "YOUR EVENTS" shows leagues + tournaments combined
- **Light/dark mode**: `next-themes` ThemeProvider in `src/components/providers.tsx`; CSS variables use space-separated RGB channels so Tailwind opacity modifiers work (`bg-bg/50`); `.light` class on `<html>` overrides all tokens; dashboard nav logo switches between lockup (dark) and mark (light)
- **Tournaments split**: separate sidebar nav items + pages for Leagues vs Tournaments, each filtering by `league_type`; shared `EventList` server component at `src/app/dashboard/_components/event-list.tsx`
- **Sortable standings**: `StandingsTable` client component (`src/components/standings/standings-table.tsx`) — clickable column headers (W, L, PCT, GB, PF, PA, DIFF), default sort wins DESC → losses ASC → point diff DESC, active column highlighted in accent. Used on both the public league page and the director league detail page. Team name links are passed as `href` prop so the same component works in both contexts.
- **Sortable stats**: `StatsTable` client component (`src/app/dashboard/stats/stats-table.tsx`) — sortable by PPG/RPG/APG/SPG/GP (default PPG DESC), player name filter input, ranks renumber on sort. Server fetches all org players (no limit); client sorts by per-game averages.
- **Global search**: `GlobalSearch` client component in the dashboard nav — debounced 250ms, queries leagues + teams + players scoped to the director's org, dropdown with type icons and subtitles, keyboard nav (↑↓ Enter Escape). `orgId` fetched in dashboard layout and passed to nav.
- **Schedule click fix**: game rows in director schedule now use stretched-link pattern — entire row links to public game page; clipboard icon is the only entry to scorekeeper setup. Prevents accidental navigation to scorekeeper when browsing the schedule.

**Access control model:**
- `/dashboard/*` — director-only, scoped to the logged-in user's org. You only see your leagues, teams, games, revenue.
- `/(public)/[orgSlug]/[leagueSlug]/*` — public, no login required (players, parents, fans)
- `/players/[playerId]` — public player profile, no login required
- Players have no dashboard — they access stats via public URLs. `memberships` table exists for future team manager roles but not yet enforced in UI.

**Post-signup flow (current):**
1. Signup → email confirm → `/api/auth/callback` → `/dashboard`
2. No org found → `OnboardingPrompt` → **`/create`** (creation wizard)
3. Wizard creates org + league + default division → `/dashboard/leagues/[id]`
4. `/dashboard/onboarding` still exists as a fallback holding page

**Hard deadline: last weekend of July 2026** — friend's ~30-team tournament. First live event. Rosters available in advance via CSV. Shifts build priority.

**Revised build order (deadline-driven):**
| Phase | Deliverable | Target |
|-------|------------|--------|
| ✅ Done | Auth, public pages, demo seed, landing page | — |
| ✅ Done | Creation wizard + league detail page | — |
| ✅ Done | CSV bulk import — teams + players (30 teams in one shot) | — |
| ✅ Done | Director dashboard — leagues, games, teams, stats, revenue, settings | — |
| ✅ Done | Add team (single) + schedule games + all 404s wired up | — |
| ✅ Done | Scorekeeper handoff — tokenized URL, QR code, 6-digit PIN | — |
| ✅ Done | Live scoring UI — mobile event entry, real-time score updates | — |
| 🔲 | Bracket view (public) + AI recap auto-trigger on game final | July 10 |
| 🔲 | QA + stress test with real data, director prep | July 24 |
| 🎯 | **July tournament — ~30 teams, live** | July 26–27 |
| Later | Stripe Connect, registration payments | Post-tournament |
| Later | Photo OCR (scorebook + bracket) | Post-tournament |

**Deferred concepts (captured in memory):**
- Guest opponent — `home_team_name` / `away_team_name` nullable fields for games where opponent isn't on Tipoff. Needed for AAU + poorly-run tournaments.
- AAU club-as-customer — independent team profiles that persist across orgs. Build after tournament organizer flow is proven.

**Active branch:** `feat/sortable-tables-search` — sortable standings + stats tables, global nav search, schedule click fix. Not yet merged to main.

**Post-MVP:** Stripe Connect, registration flow, referee management, SMS/email reminders, share graphics, custom branding, photo OCR.

---

## Key Files to Know

| File | What it does |
|------|-------------|
| `src/app/page.tsx` | Public landing page — two front doors hero, pricing, waitlist form |
| `src/app/(public)/layout.tsx` | Public nav + footer wrapper for all fan-facing pages |
| `src/app/(public)/[orgSlug]/[leagueSlug]/page.tsx` | League page — schedule, standings, teams |
| `src/app/(public)/[orgSlug]/[leagueSlug]/games/[gameId]/page.tsx` | Game detail — score, quarter scores, AI recap, box score |
| `src/app/(public)/[orgSlug]/[leagueSlug]/teams/[teamId]/page.tsx` | Team page — record, roster, game history |
| `src/app/(public)/players/[playerId]/page.tsx` | Player profile — career stats, shooting splits, recent games |
| `src/app/create/page.tsx` | Creation wizard entry — checks for existing org, renders `CreateWizard` |
| `src/app/create/create-wizard.tsx` | 3-step wizard client component (type → details → settings → create) |
| `src/app/create/actions.ts` | Server action: creates org (if needed) + league + default division |
| `src/app/dashboard/page.tsx` | Director dashboard — leagues, upcoming games, revenue |
| `src/app/dashboard/leagues/[id]/page.tsx` | League detail — public URL, quick actions, teams/schedule empty states |
| `src/app/dashboard/leagues/[id]/teams/import/page.tsx` | CSV bulk import — parse + preview + import teams/players |
| `src/app/dashboard/leagues/[id]/games/page.tsx` | Schedule view — games grouped by date, scorekeeper link per game |
| `src/app/dashboard/leagues/[id]/settings/page.tsx` | League settings — edit name/dates/visibility, PATCH /api/leagues/[id] |
| `src/app/dashboard/leagues/[id]/games/[gameId]/scorekeeper/page.tsx` | Director handoff — QR code, PIN display, copy link, regenerate |
| `src/app/dashboard/leagues/[id]/games/[gameId]/scorekeeper/scorekeeper-handoff.tsx` | Client component for handoff UI |
| `src/app/dashboard/leagues/page.tsx` | Leagues list — season-type events only, uses EventList |
| `src/app/dashboard/tournaments/page.tsx` | Tournaments list — tournament-type events only, uses EventList |
| `src/app/dashboard/_components/event-list.tsx` | Shared server component — renders league or tournament list filtered by `league_type` |
| `src/app/scorekeeper/page.tsx` | PIN entry page — custom numpad, looks up game, redirects to token URL |
| `src/app/scorekeeper/[token]/page.tsx` | Server wrapper — validates token, enforces time window, loads rosters |
| `src/app/scorekeeper/[token]/scorekeeper-ui.tsx` | Live scoring client — event entry, Realtime score updates, quarter controls |
| `src/components/providers.tsx` | ThemeProvider wrapper (next-themes) — wraps app layout |
| `src/components/standings/standings-table.tsx` | Sortable standings client component — used on public league page + director league detail |
| `src/app/dashboard/stats/stats-table.tsx` | Sortable stats client component — PPG/RPG/APG/SPG/GP columns + player name filter |
| `src/components/dashboard/global-search.tsx` | Global search client component — debounced, queries leagues/teams/players, keyboard nav |
| `src/app/api/games/[gameId]/events/route.ts` | POST/DELETE game events — token auth via admin client, no session required |
| `src/app/api/games/[gameId]/status/route.ts` | PATCH game status — start_game / next_quarter / end_game actions |
| `src/app/api/games/[gameId]/token/route.ts` | POST regenerate scorekeeper token + PIN — director-only (session required) |
| `src/app/api/scorekeeper/lookup/route.ts` | POST lookup game by 6-digit PIN within time window |
| `src/app/api/leagues/[id]/import/route.ts` | POST — bulk insert teams + players from CSV rows |
| `src/app/api/leagues/[id]/teams/route.ts` | POST — create single team in default division |
| `src/app/api/leagues/[id]/games/route.ts` | POST — create scheduled game (generates PIN automatically) |
| `src/app/api/leagues/[id]/route.ts` | PATCH — update league name/dates/visibility |
| `src/app/api/waitlist/route.ts` | POST endpoint — captures email into `waitlist` table |
| `src/lib/stripe/index.ts` | Fee calc + Checkout + Connect + Pro subscription |
| `src/lib/ai/index.ts` | Claude recap + OCR helpers |
| `src/lib/scheduling/round-robin.ts` | Circle-method round-robin generator |
| `src/lib/brackets/index.ts` | Tournament bracket logic |
| `src/types/database.ts` | All TS types + `Database` generic for Supabase client |
| `supabase/migrations/001_initial_schema.sql` | Full Postgres schema, triggers, RLS policies |
| `supabase/migrations/002_scorekeeper_pin.sql` | Adds `scorekeeper_link_pin` column, backfills existing games |
| `scripts/seed-demo.sql` | Demo data — run in Supabase SQL editor to populate South Side Hoops demo |

---

## Audience Model

Tipoff has **three distinct audiences** — not one. Conflating them leads to wrong product and copy decisions.

```
Directors  — the customer. Pay, sign up, run the product. Motivated by saving time and looking professional.
Players    — the daily user. Check stats, own career profiles, share recaps. Motivated by recognition and record.
Parents    — the passive follower. Track live scores, read game recaps, follow schedules. Motivated by their kid.
```

**The viral flywheel runs through players and parents, not directors:**
Director sets up league → Players register → Game happens → AI recap auto-generates →
**Player shares recap** → Parent reposts it → New players find Tipoff →
They tell their next director: *"Make sure the league uses Tipoff."*

**Players are the growth engine, not the acquisition channel — at least early on.**
Players can't onboard themselves. A director must come first. The stages:

| Stage | Who drives it |
|-------|--------------|
| **Early** (now) | Director-led. Go get directors directly. Players can't pull yet — nothing to pull toward. |
| **Growth** | Player-pulled. Players who've had stats tracked ask their *next* director to use Tipoff. |
| **Maturity** | Player-demanded. Enough density in a market that directors who don't use Tipoff lose players to leagues that do. |

Career stats persistence is the key mechanism: because stats follow a player *across leagues*, their
loyalty to Tipoff outlasts any single director relationship. A player who had a great season documented
on Tipoff will ask for it specifically the next time they join a new league.

**Mental model: Tipoff is a news outlet and source of truth for grassroots basketball.**
Every game has a recap (news story). Every player has a profile (bio page). Every team has a roster.
Standings are live. Schedules are up to date. This is what local radio used to do for high school sports —
now it's app-native and AI-generated.

When building features or writing copy, ask: does this serve the director, the player, or the parent?
Features often serve all three from different angles. Don't default to director-only framing.

---

## Strategy Notes

- **Two front doors:** `/create` lets directors self-identify as league *or* tournament. Same underlying product, adapted UI.
- **Distribute the work:** Players claim profiles, team managers manage rosters, scorekeepers enter scores. Director is never the bottleneck.
- **Public pages are marketing:** Every public league/tournament page carries "Powered by Tipoff" → word of mouth.
- **Data is the moat:** Years of player career stats and team history make leaving painful. Build this from day one.
- **AI is the wedge:** Recaps and OCR get directors to try. The stats page keeps players. Live scores keep parents.

Full strategy: `business-plan.md` | `master-doc.md` | `tech-architecture.md`

---

_Last updated: 2026-05-23
