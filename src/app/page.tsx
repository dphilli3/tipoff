'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  CheckCircle2,
  Trophy,
  Users,
  BarChart3,
  Smartphone,
  Zap,
  DollarSign,
  ChevronDown,
  Mail,
  Layers,
} from 'lucide-react'

/* ─── Data ───────────────────────────────────────────────────────────────── */

const PROBLEMS = [
  {
    icon: '📋',
    title: 'Scheduling Overload',
    description:
      'Juggling 12 tabs — schedules, rosters, standings, scores — just to run a single season.',
  },
  {
    icon: '💸',
    title: 'Cash Chaos',
    description:
      "Collecting registration fees via Venmo, chasing down late payments, losing track of who's paid.",
  },
  {
    icon: '📍',
    title: '"Is the game still on?"',
    description:
      'Parents texting coaches at 6pm to find out if tonight\'s game is cancelled. Players showing up to an empty gym.',
  },
  {
    icon: '🏆',
    title: 'No Record, No Memory',
    description:
      "Players play great seasons that disappear when it's over. No stats, no story, no reason to come back.",
  },
]

const FEATURES = [
  {
    icon: <Trophy className="w-6 h-6 text-accent" />,
    title: 'Leagues & Tournaments',
    description:
      'Run round-robin seasons or single/double elimination brackets from one dashboard. One platform, every format.',
    highlight: 'Season + Bracket modes',
  },
  {
    icon: <Layers className="w-6 h-6 text-accent" />,
    title: 'Live Brackets',
    description:
      'Auto-generate tournament brackets from seeds. Bracket advances automatically when games go final, visible to all viewers in real time.',
    highlight: 'Real-time progression',
  },
  {
    icon: <BarChart3 className="w-6 h-6 text-accent" />,
    title: 'Live Stats Engine',
    description:
      'Mobile-first scorekeeper UI: tap to log points, assists, steals. Undo mistakes instantly. Live scores update for everyone.',
    highlight: 'Event-sourced, zero data loss',
  },
  {
    icon: <DollarSign className="w-6 h-6 text-accent" />,
    title: 'Built-in Payments',
    description:
      'Players register and pay online. Stripe Connect puts money in your account directly. No invoicing, no chasing.',
    highlight: 'Stripe Connect Standard',
  },
  {
    icon: <Zap className="w-6 h-6 text-accent" />,
    title: 'AI Game Recaps',
    description:
      'Every game gets an auto-generated recap with headline, key plays, and stats summary. Players share them. Directors look like pros.',
    highlight: 'AI-generated, instant',
  },
  {
    icon: <Smartphone className="w-6 h-6 text-accent" />,
    title: 'Scorekeeper Handoff',
    description:
      'Send a QR code, 6-digit PIN, or SMS link. Anyone can keep score. No app download, no account needed.',
    highlight: 'Works offline too',
  },
  {
    icon: <Users className="w-6 h-6 text-accent" />,
    title: 'Public Profiles',
    description:
      'Every player gets a career stats page. Every team gets a public roster. Players share with pride.',
    highlight: 'Shareable links',
  },
]

const PRICING_PLANS = [
  {
    name: 'Free',
    price: '0',
    period: 'forever',
    description: 'For free leagues, church programs, and community orgs.',
    features: [
      '1 active league or tournament',
      'Unlimited players',
      'Live scoring & standings',
      'Scorekeeper handoff (QR / PIN)',
      'Public league pages & player profiles',
      'No payment collection',
    ],
    cta: 'Start for free',
    ctaHref: '/signup',
    featured: false,
    feeNote: null,
  },
  {
    name: 'Standard',
    price: '0',
    period: 'no monthly fee',
    description: 'Pay only when players register.',
    features: [
      'Unlimited leagues & tournaments',
      'Unlimited teams & players',
      'Online registration + payments',
      'Scorekeeper QR / PIN / SMS handoff',
      'Public standings & player profiles',
      'Basic analytics',
    ],
    cta: 'Get started free',
    ctaHref: '/signup',
    featured: true,
    feeNote: '4% + $0.50 per registration',
  },
  {
    name: 'Pro',
    price: '49',
    period: 'per month',
    description: 'For directors who want the full stack.',
    features: [
      'Everything in Standard',
      'AI game recaps',
      'Scorebook photo OCR',
      'Custom branding',
      'Priority support',
      'Reduced fee: 2% + $0.50',
    ],
    cta: 'Start free trial',
    ctaHref: '/signup?plan=pro',
    featured: false,
    feeNote: '2% + $0.50 per registration',
  },
]

const FAQS = [
  {
    q: 'Does Tipoff work for AAU programs?',
    a: "Yes. AAU programs can use Tipoff for league play, standalone tournaments, or both. Age-based divisions (U-12, U-14, U-16, U-18) are built in. Registration fees go directly into your Stripe account. We never hold funds. Directors running multiple age groups can manage them as separate divisions under one league.",
  },
  {
    q: 'Do players need to download an app?',
    a: "No. Everything is web-based. Players can view schedules, stats, and standings from any browser. Scorekeepers get a link via QR code, PIN, or SMS. No download required. Directors have a full web dashboard.",
  },
  {
    q: 'I\'m a player — can I claim my profile?',
    a: "Yes. Once your director sets up your league on Tipoff, you'll get a link to claim your player profile. From there you can see your career stats across every season and league you've played in on Tipoff, all in one place. No app download required.",
  },
  {
    q: 'Can parents follow along without making an account?',
    a: "Absolutely. Every league and game on Tipoff has a public page. Share the link and anyone can follow live scores, view the schedule, and read game recaps without signing up for anything.",
  },
  {
    q: 'Will my stats carry over if I join a different league on Tipoff?',
    a: "Yes. Your player profile is tied to you, not the league. Every season you play on any Tipoff league rolls up into your career stats page. Think of it as your basketball résumé. It grows every season.",
  },
  {
    q: 'How does the scorekeeper handoff work?',
    a: "Before each game, you tap 'Hand Off' and choose: share a QR code on your phone, read out a 6-digit PIN, or send an SMS link. Anyone clicks the link and starts scoring. No login, no app. The session can also be passed back at any time.",
  },
  {
    q: 'How do payments work? Do you hold my money?',
    a: "We use Stripe Connect Standard, which means your players pay directly into your Stripe account. We collect a small platform fee at registration time. You see your money in your Stripe dashboard immediately. We never hold it.",
  },
  {
    q: 'Can I import my existing schedule or roster?',
    a: "Yes. The league setup wizard has an AI import step: paste a schedule from a spreadsheet or email and it auto-parses teams, dates, and times. Roster import from CSV is also supported.",
  },
  {
    q: 'What happens if there is no internet at the gym?',
    a: "The scorekeeper app works offline via service worker. Events are queued locally and synced automatically when connectivity is restored. Stats will appear in real-time for online viewers once the sync completes.",
  },
  {
    q: 'Is there a contract or commitment?',
    a: "No contracts, no commitments. Month-to-month billing. Cancel any time from your dashboard. Your data is exportable in CSV at any time.",
  },
]

const STATS = [
  { value: 'Free', label: 'To get started' },
  { value: '4%', label: 'Per registration (leagues)' },
  { value: '5%', label: 'Per entry (tournaments, $999 cap)' },
  { value: '0', label: 'Lock-in contracts' },
]

/* ─── Components ─────────────────────────────────────────────────────────── */

function WaitlistForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    setStatus('loading')
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, source: 'hero' }),
      })
      const data = await res.json()
      if (res.ok) {
        setStatus('success')
        setMessage(data.message ?? "You're on the list!")
        setEmail('')
      } else {
        setStatus('error')
        setMessage(data.error ?? 'Something went wrong.')
      }
    } catch {
      setStatus('error')
      setMessage('Something went wrong. Try again.')
    }
  }

  if (status === 'success') {
    return (
      <div className="flex items-center justify-center gap-2 text-sm text-success mb-4">
        <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
        {message}
      </div>
    )
  }

  return (
    <div className="mb-4">
      <p className="text-xs text-text-muted mb-2">Not ready yet? Get updates when we launch.</p>
      <form onSubmit={handleSubmit} className="flex items-center gap-2 max-w-sm mx-auto">
        <div className="relative flex-1">
          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
          <input
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full bg-surface-2 border border-border rounded-lg pl-9 pr-3 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:border-accent focus:ring-1 focus:ring-accent/30 min-h-0"
          />
        </div>
        <button
          type="submit"
          disabled={status === 'loading'}
          className="btn btn-secondary btn-sm flex-shrink-0 whitespace-nowrap"
        >
          {status === 'loading' ? 'Saving…' : 'Notify me'}
        </button>
      </form>
      {status === 'error' && (
        <p className="text-xs text-error mt-1 text-center">{message}</p>
      )}
    </div>
  )
}

function NavBar() {
  return (
    <nav className="fixed top-0 inset-x-0 z-50 h-16 flex items-center px-4 md:px-8 border-b border-border/50 bg-bg/80 backdrop-blur-md">
      {/* Left — logo */}
      <div className="flex-1">
        <Link href="/" className="flex items-center gap-2 min-h-0 w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/tipoff-mark.svg" alt="" className="h-8 w-8 rounded-xl flex-shrink-0" aria-hidden="true" />
          <span className="font-display text-2xl text-accent tracking-wider">TIPOFF</span>
        </Link>
      </div>

      {/* Center — nav links (truly centered) */}
      <div className="hidden md:flex items-center gap-8 text-sm text-text-secondary">
        <Link href="#features" className="hover:text-text transition-colors">Features</Link>
        <Link href="#for-players" className="hover:text-text transition-colors">For Players</Link>
        <Link href="#pricing" className="hover:text-text transition-colors">Pricing</Link>
        <Link href="#faq" className="hover:text-text transition-colors">FAQ</Link>
      </div>

      {/* Right — auth CTAs */}
      <div className="flex-1 flex items-center justify-end gap-3">
        <Link href="/login" className="hidden md:inline-flex btn btn-ghost text-sm px-4 py-2">
          Sign in
        </Link>
        <Link href="/signup" className="btn btn-primary btn-sm md:btn">
          Get started
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </nav>
  )
}

function HeroSection() {
  return (
    <section className="relative min-h-dvh flex flex-col items-center justify-center px-4 pt-16 overflow-hidden">
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/4 w-96 h-96 bg-gold/3 rounded-full blur-3xl" />
        {/* Court lines decoration */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-80 h-40 border-t-2 border-l-2 border-r-2 border-border/30 rounded-t-full" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2 h-20 bg-border/30" />
      </div>

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        {/* Eyebrow */}
        <div className="inline-flex items-center gap-2 bg-accent-muted border border-accent/20 rounded-full px-4 py-1.5 mb-8">
          <span className="live-dot" />
          <span className="text-accent text-xs font-semibold tracking-widest uppercase">
            Now in open beta
          </span>
        </div>

        {/* Headline */}
        <h1 className="font-display text-6xl md:text-8xl lg:text-9xl text-text leading-none mb-6 tracking-wide">
          THE OS FOR
          <br />
          <span className="text-gradient">GRASSROOTS</span>
          <br />
          BASKETBALL
        </h1>

        {/* Subhead */}
        <p className="text-lg md:text-xl text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
          Where leagues run. Where players shine. Where parents follow.
          <br className="hidden md:block" />
          <span className="text-text-muted text-base">
            Schedules, live scores, stats, recaps — all in one place. No spreadsheets. No group chats. No app download.
          </span>
        </p>

        {/* CTAs — two doors */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
          <Link href="/signup" className="btn btn-primary btn-lg w-full sm:w-auto">
            Start your free league
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link href="#for-players" className="btn btn-secondary btn-lg w-full sm:w-auto">
            I'm a player or parent
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* Waitlist email capture */}
        <WaitlistForm />

        {/* Social proof */}
        <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-text-muted mt-8">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
            No credit card required
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
            Setup in under 10 minutes
          </span>
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-success flex-shrink-0" />
            Cancel anytime
          </span>
        </div>
      </div>

      {/* Dashboard preview mockup */}
      <div className="relative z-10 w-full max-w-5xl mx-auto mt-16 px-4">
        <div className="relative rounded-2xl overflow-hidden border border-border shadow-2xl">
          {/* Browser chrome */}
          <div className="bg-surface-2 px-4 py-3 flex items-center gap-2 border-b border-border">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-error/50" />
              <div className="w-3 h-3 rounded-full bg-warning/50" />
              <div className="w-3 h-3 rounded-full bg-success/50" />
            </div>
            <div className="flex-1 mx-4 bg-bg rounded-md px-3 py-1 text-xs text-text-muted font-mono text-center">
              app.tipoff.app/dashboard
            </div>
          </div>
          {/* Mock dashboard content */}
          <div className="bg-surface p-6 min-h-[300px] md:min-h-[420px]">
            {/* Header row */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <div className="skeleton h-5 w-36 mb-2 rounded" />
                <div className="skeleton h-3 w-24 rounded" />
              </div>
              <div className="skeleton h-10 w-32 rounded-lg" />
            </div>
            {/* Stat cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              {[
                { val: '8', label: 'Teams', color: 'accent' },
                { val: '24', label: 'Games', color: 'text' },
                { val: '$2,400', label: 'Revenue', color: 'gold' },
                { val: '3', label: "Today's Games", color: 'text' },
              ].map((s) => (
                <div key={s.label} className="bg-surface-2 rounded-xl p-4 border border-border">
                  <div className={`font-display text-2xl ${s.color === 'accent' ? 'text-accent' : s.color === 'gold' ? 'text-gold' : 'text-text'} leading-none mb-1`}>
                    {s.val}
                  </div>
                  <div className="text-xs text-text-muted">{s.label}</div>
                </div>
              ))}
            </div>
            {/* Today's games */}
            <div className="space-y-2">
              {[
                { home: 'Ballers', away: 'Hoopers', time: '7:00 PM', live: true },
                { home: 'Nets', away: 'Rim Rockers', time: '8:30 PM', live: false },
                { home: 'Kings', away: 'Warriors', time: '10:00 PM', live: false },
              ].map((g) => (
                <div key={g.home} className="bg-surface-2 rounded-lg px-4 py-3 flex items-center justify-between border border-border">
                  <div className="flex items-center gap-3">
                    {g.live && <span className="live-dot" />}
                    <span className="text-sm font-medium text-text">{g.home} vs {g.away}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {g.live ? (
                      <span className="badge badge-accent">LIVE</span>
                    ) : (
                      <span className="text-xs text-text-muted font-mono">{g.time}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {/* Glow under preview */}
        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-3/4 h-20 bg-accent/10 blur-3xl rounded-full" />
      </div>
    </section>
  )
}

function StatsSection() {
  return (
    <section className="py-16 border-y border-border">
      <div className="max-w-5xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          {STATS.map((s) => (
            <div key={s.label} className="text-center">
              <div className="font-display text-4xl md:text-5xl text-accent mb-1 leading-none">
                {s.value}
              </div>
              <div className="text-sm text-text-muted">{s.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function ProblemSection() {
  return (
    <section className="py-24 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="section-eyebrow mb-3">The Problem</p>
          <h2 className="font-display text-5xl md:text-6xl text-text leading-none mb-4">
            GRASSROOTS BALL
            <br />
            DESERVES BETTER
          </h2>
          <p className="text-text-secondary max-w-2xl mx-auto">
            Directors burning weekends on logistics. Players with nothing to show for a great season.
            Parents driving blind. It all gets fixed the moment a league runs on Tipoff.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PROBLEMS.map((p) => (
            <div key={p.title} className="card-hover flex gap-4 p-5">
              <span className="text-3xl flex-shrink-0">{p.icon}</span>
              <div>
                <h3 className="font-sans font-semibold text-text mb-1">{p.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed">{p.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 p-6 bg-accent-muted border border-accent/20 rounded-xl text-center">
          <p className="text-accent font-semibold">
            Tipoff replaces all of this. One platform for directors, players, and parents alike.
          </p>
        </div>
      </div>
    </section>
  )
}

function FeaturesSection() {
  return (
    <section id="features" className="py-24 px-4 bg-surface/50">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="section-eyebrow mb-3">Features</p>
          <h2 className="font-display text-5xl md:text-6xl text-text leading-none mb-4">
            EVERYTHING YOUR
            <br />
            LEAGUE NEEDS
          </h2>
          <p className="text-text-secondary max-w-2xl mx-auto">
            From the first registration payment to the final buzzer recap — Tipoff handles it.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f) => (
            <div key={f.title} className="card-hover p-6 flex flex-col gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent-muted flex items-center justify-center flex-shrink-0">
                {f.icon}
              </div>
              <div>
                <h3 className="font-sans font-semibold text-text text-base mb-2">{f.title}</h3>
                <p className="text-sm text-text-secondary leading-relaxed mb-3">{f.description}</p>
                <span className="badge badge-accent">{f.highlight}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function PlayerParentSection() {
  return (
    <section id="for-players" className="py-24 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="section-eyebrow mb-3">For Players & Parents</p>
          <h2 className="font-display text-5xl md:text-6xl text-text leading-none mb-4">
            YOUR SEASON.
            <br />
            <span className="text-gradient">DOCUMENTED.</span>
          </h2>
          <p className="text-text-secondary max-w-2xl mx-auto">
            Tipoff isn't just a tool for directors. It's where players build their basketball résumé
            and parents never miss a moment.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          {/* Players card */}
          <div className="card p-8 flex flex-col gap-6 border border-border">
            <div>
              <span className="badge badge-accent mb-4">For Players</span>
              <h3 className="font-display text-3xl text-text leading-none mb-3">
                YOUR CAREER.<br />YOUR NUMBERS.<br />FOREVER.
              </h3>
              <p className="text-text-secondary text-sm leading-relaxed">
                Every point, assist, and steal rolls up into your player profile across every league
                and season you play on Tipoff. Claim your page and share it. No app download needed.
              </p>
            </div>

            {/* Mock player profile card */}
            <div className="bg-surface-2 rounded-xl border border-border overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0">
                  <span className="font-display text-accent text-lg">23</span>
                </div>
                <div>
                  <div className="font-semibold text-text text-sm">DeShawn Jordan</div>
                  <div className="text-xs text-text-muted">Chicago Ballers · Men's Open</div>
                </div>
                <div className="ml-auto">
                  <span className="badge badge-accent">Season 4</span>
                </div>
              </div>
              {/* Career stat bar */}
              <div className="grid grid-cols-4 divide-x divide-border">
                {[
                  { label: 'Career PTS', val: '847' },
                  { label: 'PPG', val: '18.2' },
                  { label: 'APG', val: '4.1' },
                  { label: 'Seasons', val: '4' },
                ].map((s) => (
                  <div key={s.label} className="px-3 py-4 text-center">
                    <div className="font-display text-xl text-accent leading-none mb-1">{s.val}</div>
                    <div className="text-xs text-text-muted">{s.label}</div>
                  </div>
                ))}
              </div>
              {/* Recent games */}
              <div className="px-5 py-3 border-t border-border">
                <div className="text-xs text-text-muted mb-2 font-semibold uppercase tracking-wider">Recent</div>
                <div className="space-y-2">
                  {[
                    { game: 'vs Hoopers', pts: 34, ast: 3, reb: 6, result: 'W' },
                    { game: 'vs Rim Rockers', pts: 22, ast: 5, reb: 4, result: 'W' },
                  ].map((g) => (
                    <div key={g.game} className="flex items-center justify-between text-xs">
                      <span className="text-text-secondary">{g.game}</span>
                      <div className="flex items-center gap-3 font-mono">
                        <span className="text-text">{g.pts}pts</span>
                        <span className="text-text-muted">{g.ast}ast</span>
                        <span className="text-text-muted">{g.reb}reb</span>
                        <span className="text-success font-bold">{g.result}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <ul className="space-y-3">
              {[
                'Career stats persist across every league and season',
                'Shareable profile link, no account required to view',
                'Claim your page in seconds with your phone number',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
                  <span className="text-text-secondary">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Parents card */}
          <div className="card p-8 flex flex-col gap-6 border border-border">
            <div>
              <span className="badge bg-gold/10 text-gold border border-gold/20 mb-4">For Parents</span>
              <h3 className="font-display text-3xl text-text leading-none mb-3">
                KNOW THE SCORE<br />BEFORE YOU<br />PARK THE CAR.
              </h3>
              <p className="text-text-secondary text-sm leading-relaxed">
                Live scores, the full schedule, and game recaps, all from a single link your director
                shares. No app. No account. Just open it and follow along.
              </p>
            </div>

            {/* Mock live score widget */}
            <div className="bg-surface-2 rounded-xl border border-border overflow-hidden">
              {/* Live game header */}
              <div className="px-5 py-3 border-b border-border flex items-center gap-2">
                <span className="live-dot" />
                <span className="text-xs font-semibold text-accent uppercase tracking-wider">Live Now</span>
                <span className="text-xs text-text-muted ml-auto font-mono">Q3 · 8:14</span>
              </div>
              {/* Score */}
              <div className="px-5 py-6 flex items-center justify-between">
                <div className="text-center">
                  <div className="text-xs text-text-muted mb-1">BALLERS</div>
                  <div className="font-display text-5xl text-accent leading-none">54</div>
                </div>
                <div className="font-display text-xl text-text-muted">VS</div>
                <div className="text-center">
                  <div className="text-xs text-text-muted mb-1">HOOPERS</div>
                  <div className="font-display text-5xl text-text leading-none">49</div>
                </div>
              </div>
              {/* Last play */}
              <div className="px-5 py-3 border-t border-border text-xs text-text-muted flex items-center justify-between">
                <span>#23 Jordan — 3 PTS · 8:21 Q3</span>
                <span className="flex items-center gap-1">👁 <span className="text-text-secondary">62 watching</span></span>
              </div>
            </div>

            {/* Upcoming game card */}
            <div className="bg-surface-2 rounded-xl border border-border px-5 py-4">
              <div className="text-xs text-text-muted mb-2 font-semibold uppercase tracking-wider">Next game</div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-text">Ballers vs Rim Rockers</div>
                  <div className="text-xs text-text-muted mt-0.5">Thu, May 22 · 7:00 PM · Park District Gym</div>
                </div>
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm">📅</span>
                </div>
              </div>
            </div>

            <ul className="space-y-3">
              {[
                'Live scores, updated in real time',
                'Full schedule in one place — no more "when is the game?" texts',
                'Instant recap after every final buzzer',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-gold flex-shrink-0 mt-0.5" />
                  <span className="text-text-secondary">{item}</span>
                </li>
              ))}
            </ul>
          </div>

        </div>
      </div>
    </section>
  )
}

function ScorekeeperSection() {
  return (
    <section className="py-24 px-4 overflow-hidden bg-surface/50">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="section-eyebrow mb-4">Scorekeeper Handoff</p>
            <h2 className="font-display text-5xl md:text-6xl text-text leading-none mb-6">
              ANYONE CAN
              <br />
              KEEP SCORE
            </h2>
            <p className="text-text-secondary mb-8 leading-relaxed">
              No more scrambling to find a scorekeeper. Before tip-off, open Tipoff and hand off
              the session via QR code, PIN, or SMS. The person on the sideline taps their phone
              and they're live. No download, no account, no friction.
            </p>
            <ul className="space-y-4 mb-8">
              {[
                { icon: '📱', text: 'QR code on your screen. Scan and go.' },
                { icon: '🔢', text: '6-digit PIN. Just read it out loud.' },
                { icon: '💬', text: 'SMS link to any phone number' },
                { icon: '📶', text: 'Works offline with no WiFi' },
              ].map((item) => (
                <li key={item.text} className="flex items-start gap-3">
                  <span className="text-xl flex-shrink-0">{item.icon}</span>
                  <span className="text-text-secondary text-sm">{item.text}</span>
                </li>
              ))}
            </ul>
            <Link href="/signup" className="btn btn-primary">
              Start your free league
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Phone mockup */}
          <div className="relative flex justify-center">
            <div className="relative w-72 bg-surface-2 rounded-[2.5rem] border-4 border-border shadow-2xl overflow-hidden">
              {/* Phone notch */}
              <div className="bg-surface-2 h-10 flex items-center justify-center">
                <div className="w-24 h-5 bg-bg rounded-full" />
              </div>
              {/* Phone content — score UI */}
              <div className="bg-bg p-4">
                {/* Score header */}
                <div className="text-center mb-4">
                  <div className="text-xs text-text-muted mb-2 font-mono">Q2 • 14:32</div>
                  <div className="flex items-center justify-center gap-6">
                    <div className="text-center">
                      <div className="font-display text-3xl text-text">BALLERS</div>
                      <div className="font-display text-4xl text-accent">38</div>
                    </div>
                    <div className="text-text-muted font-display text-2xl">VS</div>
                    <div className="text-center">
                      <div className="font-display text-3xl text-text">HOOPERS</div>
                      <div className="font-display text-4xl text-text">31</div>
                    </div>
                  </div>
                </div>
                {/* Action buttons */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {['2 PTS', '3 PTS', 'FT'].map((a) => (
                    <button
                      key={a}
                      className="bg-accent rounded-xl py-3 text-white font-display text-sm text-center min-h-0"
                    >
                      {a}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {['AST', 'REB', 'STL'].map((a) => (
                    <button
                      key={a}
                      className="bg-surface rounded-xl py-3 text-text-secondary font-display text-sm text-center border border-border min-h-0"
                    >
                      {a}
                    </button>
                  ))}
                </div>
                {/* Last action */}
                <div className="mt-3 bg-surface-2 rounded-lg px-3 py-2 text-xs text-text-muted flex items-center justify-between">
                  <span>#23 Jordan — 2 PTS</span>
                  <button className="text-accent text-xs min-h-0">Undo</button>
                </div>
              </div>
            </div>
            {/* Floating badges */}
            <div className="absolute -right-4 top-12 bg-surface-2 border border-border rounded-xl px-3 py-2 shadow-xl">
              <div className="text-xs text-text-muted mb-0.5">Session handed to</div>
              <div className="text-sm font-semibold text-text">Marcus (QR)</div>
            </div>
            <div className="absolute -left-4 bottom-20 bg-accent rounded-xl px-3 py-2 shadow-xl shadow-accent/30">
              <div className="text-xs text-white font-semibold">📡 Live — 47 viewers</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function AISection() {
  return (
    <section className="py-24 px-4 overflow-hidden">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Recap card */}
          <div className="relative">
            <div className="card p-6 max-w-md">
              <div className="flex items-center gap-2 mb-4">
                <span className="badge badge-accent">AI Recap</span>
                <span className="text-xs text-text-muted">Game #47 • Tue May 13</span>
              </div>
              <h3 className="font-display text-2xl text-text mb-3 leading-tight">
                JORDAN'S 34-POINT EXPLOSION LIFTS BALLERS OVER HOOPERS IN OVERTIME THRILLER
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed mb-4">
                DeShawn Jordan put on a show Tuesday night, dropping 34 points on 12-of-19 shooting
                including five three-pointers as the Ballers survived a furious Hoopers comeback to
                win 89-82 in overtime. Marcus Webb added 18 and 9 assists for the Ballers, who
                improve to 6-2 on the season.
              </p>
              {/* Box score mini */}
              <div className="bg-surface-2 rounded-lg overflow-hidden">
                <div className="grid grid-cols-5 text-xs text-text-muted px-3 py-2 border-b border-border">
                  <span className="col-span-2">Player</span>
                  <span className="text-center">PTS</span>
                  <span className="text-center">REB</span>
                  <span className="text-center">AST</span>
                </div>
                {[
                  { name: 'D. Jordan', pts: 34, reb: 6, ast: 3 },
                  { name: 'M. Webb', pts: 18, reb: 4, ast: 9 },
                  { name: 'T. Harris', pts: 15, reb: 11, ast: 2 },
                ].map((p) => (
                  <div key={p.name} className="grid grid-cols-5 text-xs px-3 py-2 border-b border-border last:border-0">
                    <span className="col-span-2 text-text font-medium">{p.name}</span>
                    <span className="text-center text-text-secondary">{p.pts}</span>
                    <span className="text-center text-text-secondary">{p.reb}</span>
                    <span className="text-center text-text-secondary">{p.ast}</span>
                  </div>
                ))}
              </div>
            </div>
            {/* Floating share badge */}
            <div className="absolute -bottom-4 -right-4 bg-gold rounded-xl px-4 py-2 shadow-xl shadow-gold/30">
              <div className="text-sm font-bold text-bg">📤 Shared 23×</div>
            </div>
          </div>

          <div>
            <p className="section-eyebrow mb-4">AI Recaps</p>
            <h2 className="font-display text-5xl md:text-6xl text-text leading-none mb-6">
              EVERY GAME
              <br />
              GETS A STORY
            </h2>
            <p className="text-text-secondary mb-6 leading-relaxed">
              The moment the final buzzer sounds, Tipoff writes the story of the game.
              Headline, narrative, key plays, full box score — all in seconds.
              The player who dropped 34 shares it. Their parents screenshot it.
              The memories don't disappear when the season ends.
            </p>
            <p className="text-text-secondary mb-8 leading-relaxed">
              Got a scorebook from a game played offline? Upload a photo and our OCR pipeline
              extracts every stat, player by player, so no one's night goes undocumented.
            </p>
            <Link href="/signup" className="btn btn-primary">
              Try it yourself
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}

function PricingSection() {
  return (
    <section id="pricing" className="py-24 px-4 bg-surface/50">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <p className="section-eyebrow mb-3">Pricing</p>
          <h2 className="font-display text-5xl md:text-6xl text-text leading-none mb-4">
            SIMPLE, HONEST
            <br />
            PRICING
          </h2>
          <p className="text-text-secondary max-w-xl mx-auto">
            No upfront cost. No monthly fee required. We earn a small platform fee only when
            players register. Our incentives are aligned with yours.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
          {PRICING_PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`relative rounded-2xl border p-8 flex flex-col gap-6 ${
                plan.featured
                  ? 'bg-surface border-accent shadow-accent'
                  : 'bg-surface border-border'
              }`}
            >
              {plan.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-white text-xs font-bold px-4 py-1 rounded-full">
                  MOST POPULAR
                </div>
              )}

              <div>
                <h3 className="font-display text-2xl text-text mb-1">{plan.name}</h3>
                <p className="text-sm text-text-muted">{plan.description}</p>
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-text-muted text-lg">$</span>
                <span className="font-display text-5xl text-text leading-none">{plan.price}</span>
                <span className="text-text-muted text-sm">/{plan.period}</span>
              </div>

              <ul className="space-y-3 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className={`w-4 h-4 flex-shrink-0 mt-0.5 ${plan.featured ? 'text-accent' : 'text-success'}`} />
                    <span className="text-text-secondary">{f}</span>
                  </li>
                ))}
              </ul>

              {plan.feeNote && (
                <div className="bg-accent-muted border border-accent/20 rounded-lg px-3 py-2 text-center">
                  <span className="text-xs text-accent font-semibold">{plan.feeNote}</span>
                  <span className="text-xs text-text-muted ml-1">+ Stripe fees</span>
                </div>
              )}

              <Link
                href={plan.ctaHref}
                className={plan.featured ? 'btn btn-primary' : 'btn btn-secondary'}
              >
                {plan.cta}
                {!plan.ctaHref.startsWith('mailto') && <ArrowRight className="w-4 h-4" />}
              </Link>
            </div>
          ))}
        </div>

        <p className="text-center text-sm text-text-muted mt-8">
          Tournament registrations: flat 5% capped at $999. Stripe's standard processing fees
          (2.9% + $0.30) apply on top of Tipoff's fee and are paid by the player.
        </p>
      </div>
    </section>
  )
}

function FAQSection() {
  return (
    <section id="faq" className="py-24 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-16">
          <p className="section-eyebrow mb-3">FAQ</p>
          <h2 className="font-display text-5xl md:text-6xl text-text leading-none">
            QUESTIONS?
          </h2>
        </div>

        <div className="space-y-4">
          {FAQS.map((faq) => (
            <details
              key={faq.q}
              className="group card border border-border rounded-xl overflow-hidden"
            >
              <summary className="flex items-center justify-between px-6 py-5 cursor-pointer list-none font-semibold text-text text-sm hover:text-accent transition-colors min-h-touch">
                {faq.q}
                <ChevronDown className="w-4 h-4 text-text-muted group-open:rotate-180 transition-transform flex-shrink-0" />
              </summary>
              <div className="px-6 pb-5 text-sm text-text-secondary leading-relaxed">
                {faq.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

function CTASection() {
  return (
    <section className="py-24 px-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-accent/5" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-accent/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-3xl mx-auto text-center">
        <h2 className="font-display text-5xl md:text-7xl text-text leading-none mb-6">
          YOUR LEAGUE.
          <br />
          <span className="text-gradient">ELEVATED.</span>
        </h2>
        <p className="text-text-secondary text-lg mb-10 max-w-xl mx-auto">
          Be one of the first to run your league, AAU program, or tournament on Tipoff.
          Give your players the stats page they've always deserved.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link href="/signup" className="btn btn-primary btn-lg w-full sm:w-auto">
            Create your free league
            <ArrowRight className="w-5 h-5" />
          </Link>
          <Link href="mailto:hello@tipoff.app" className="btn btn-secondary btn-lg w-full sm:w-auto">
            Talk to us first
          </Link>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="border-t border-border py-12 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-12">
          <div className="col-span-2 md:col-span-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/tipoff-lockup-dark.svg" alt="Tipoff" className="h-7 w-auto mb-3" />
            <p className="text-sm text-text-muted leading-relaxed">
              The OS for grassroots basketball. Run your gym from your phone.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-text text-sm mb-4">Product</h4>
            <ul className="space-y-2">
              {[
                { label: 'Features', href: '#features' },
                { label: 'For Players', href: '#for-players' },
                { label: 'Pricing', href: '#pricing' },
                { label: 'FAQ', href: '#faq' },
              ].map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-text-muted hover:text-text transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-text text-sm mb-4">Company</h4>
            <ul className="space-y-2">
              {[
                { label: 'Blog', href: '/blog' },
                { label: 'Privacy', href: '/privacy' },
                { label: 'Terms', href: '/terms' },
              ].map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-text-muted hover:text-text transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-text text-sm mb-4">Support</h4>
            <ul className="space-y-2">
              {[
                { label: 'Contact', href: 'mailto:hello@tipoff.app' },
                { label: 'Twitter / X', href: 'https://twitter.com/gettipoff' },
              ].map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-text-muted hover:text-text transition-colors">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="divider pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-text-muted">
            © {new Date().getFullYear()} Tipoff. All rights reserved.
          </p>
          <p className="text-xs text-text-muted">
            Made for the gym rat in all of us 🏀
          </p>
        </div>
      </div>
    </footer>
  )
}

/* ─── Page ───────────────────────────────────────────────────────────────── */

export default function LandingPage() {
  return (
    <>
      <NavBar />
      <main>
        <HeroSection />
        <StatsSection />
        <ProblemSection />
        <FeaturesSection />
        <PlayerParentSection />
        <ScorekeeperSection />
        <AISection />
        <PricingSection />
        <FAQSection />
        <CTASection />
      </main>
      <Footer />
    </>
  )
}
