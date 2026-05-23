import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Plus, Trophy, ArrowRight, Calendar, DollarSign, Users } from 'lucide-react'
import { StatCard } from '@/components/ui/card'
import { Badge, GameStatusBadge } from '@/components/ui/badge'
import { formatGameDateTime, formatDollars } from '@/lib/utils/format'
import type { League, Organization, GameStatus } from '@/types/database'

// Lightweight shapes returned by these specific queries
type LeagueSummary = Pick<
  League,
  'id' | 'name' | 'slug' | 'league_type' | 'registration_open' | 'season_start' | 'season_end'
>

interface UpcomingGame {
  id: string
  league_id: string
  scheduled_at: string
  status: GameStatus
  home_score: number
  away_score: number
  home_team: { id: string; name: string } | null
  away_team: { id: string; name: string } | null
}

export default async function DashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Fetch the user's organization
  const { data: orgData } = await supabase
    .from('organizations')
    .select('*')
    .eq('owner_user_id', user!.id)
    .single()

  const org = orgData as Organization | null

  if (!org) {
    // First-time user — no org yet
    return <OnboardingPrompt userName={user?.user_metadata?.full_name ?? 'there'} />
  }

  // Get league IDs for this org first (needed for games + revenue queries)
  const { data: orgLeagueIds } = await supabase
    .from('leagues')
    .select('id')
    .eq('organization_id', org.id)

  const leagueIds: string[] = (orgLeagueIds ?? []).map((l) => (l as { id: string }).id)

  // Fetch dashboard data in parallel
  const [leaguesRes, gamesRes, revenueRes, divisionIdsRes] = await Promise.all([
    supabase
      .from('leagues')
      .select('id, name, slug, league_type, registration_open, season_start, season_end')
      .eq('organization_id', org.id)
      .order('season_start', { ascending: true })
      .limit(5),

    supabase
      .from('games')
      .select(`
        id, league_id, scheduled_at, status, home_score, away_score,
        home_team:teams!games_home_team_id_fkey(id, name),
        away_team:teams!games_away_team_id_fkey(id, name)
      `)
      .in('league_id', leagueIds)
      .gte('scheduled_at', new Date().toISOString())
      .order('scheduled_at', { ascending: true })
      .limit(5),

    supabase
      .from('registrations')
      .select('amount_cents')
      .eq('status', 'paid')
      .in('league_id', leagueIds),

    // Teams live under divisions; get division IDs first
    supabase
      .from('divisions')
      .select('id')
      .in('league_id', leagueIds),
  ])

  const leagues: LeagueSummary[] = (leaguesRes.data ?? []) as LeagueSummary[]
  const upcomingGames: UpcomingGame[] = (gamesRes.data ?? []) as unknown as UpcomingGame[]
  const totalRevenue = (revenueRes.data ?? []).reduce(
    (sum, r) => sum + ((r as { amount_cents: number }).amount_cents ?? 0),
    0
  )
  const divisionIds: string[] = (divisionIdsRes.data ?? []).map(
    (d) => (d as { id: string }).id
  )

  // Count teams across all divisions
  const { count: teamCount } = await supabase
    .from('teams')
    .select('*', { count: 'exact', head: true })
    .in('division_id', divisionIds)

  const displayName = user?.user_metadata?.full_name?.split(' ')[0] ?? 'Director'

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-text leading-none">
            HEY, {displayName.toUpperCase()} 👋
          </h1>
          <p className="text-text-muted text-sm mt-1">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <Link href="/create" className="btn btn-primary flex-shrink-0">
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New League</span>
        </Link>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Leagues"
          value={leagues.length}
          icon={<Trophy className="w-4 h-4 text-accent" />}
          accent
        />
        <StatCard
          label="Teams"
          value={teamCount ?? 0}
          icon={<Users className="w-4 h-4 text-text-secondary" />}
        />
        <StatCard
          label="Upcoming Games"
          value={upcomingGames.length}
          icon={<Calendar className="w-4 h-4 text-text-secondary" />}
        />
        <StatCard
          label="Total Revenue"
          value={formatDollars(totalRevenue)}
          icon={<DollarSign className="w-4 h-4 text-gold" />}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming games */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-text">UPCOMING GAMES</h2>
            <Link
              href="/dashboard/games"
              className="text-xs text-text-muted hover:text-accent transition-colors flex items-center gap-1"
            >
              View all
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {upcomingGames.length === 0 ? (
            <EmptyState
              icon="📅"
              title="No upcoming games"
              description="Add games to your league schedule to see them here."
              action={{ label: 'Go to schedule', href: '/dashboard/games' }}
            />
          ) : (
            <div className="space-y-2">
              {upcomingGames.map((game) => (
                <Link
                  key={game.id}
                  href={`/dashboard/leagues/${game.league_id}/games/${game.id}/scorekeeper`}
                  className="bg-surface border border-border rounded-xl px-4 py-3 flex items-center justify-between gap-4 hover:border-accent/30 hover:bg-surface-2/50 transition-all"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text truncate">
                      {game.home_team?.name ?? 'TBD'} vs {game.away_team?.name ?? 'TBD'}
                    </p>
                    <p className="text-xs text-text-muted">
                      {formatGameDateTime(game.scheduled_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {game.status === 'in_progress' && (
                      <span className="font-display text-lg text-accent">
                        {game.home_score} – {game.away_score}
                      </span>
                    )}
                    <GameStatusBadge status={game.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Leagues */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-text">YOUR LEAGUES</h2>
            <Link
              href="/dashboard/leagues"
              className="text-xs text-text-muted hover:text-accent transition-colors flex items-center gap-1"
            >
              View all
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {leagues.length === 0 ? (
            <EmptyState
              icon="🏆"
              title="No leagues yet"
              description="Create your first league to get started."
              action={{ label: 'Create league', href: '/create' }}
            />
          ) : (
            <div className="space-y-2">
              {leagues.map((league) => (
                <Link
                  key={league.id}
                  href={`/dashboard/leagues/${league.id}`}
                  className="block bg-surface border border-border hover:border-border-2 rounded-xl px-4 py-3 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text truncate">{league.name}</p>
                      <p className="text-xs text-text-muted capitalize">{league.league_type}</p>
                    </div>
                    {league.registration_open && (
                      <Badge variant="gold">Reg. Open</Badge>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}

          <Link href="/create" className="btn btn-secondary btn-sm w-full">
            <Plus className="w-4 h-4" />
            New league
          </Link>
        </div>
      </div>
    </div>
  )
}

/* ─── Empty State ────────────────────────────────────────────────────────── */

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: string
  title: string
  description: string
  action: { label: string; href: string }
}) {
  return (
    <div className="bg-surface border border-border border-dashed rounded-xl p-8 text-center">
      <div className="text-4xl mb-3">{icon}</div>
      <h3 className="font-semibold text-text text-sm mb-1">{title}</h3>
      <p className="text-xs text-text-muted mb-4">{description}</p>
      <Link href={action.href} className="btn btn-secondary btn-sm">
        {action.label}
      </Link>
    </div>
  )
}

/* ─── Onboarding Prompt ──────────────────────────────────────────────────── */

function OnboardingPrompt({ userName }: { userName: string }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="text-6xl mb-6">🏀</div>
      <h1 className="font-display text-5xl text-text mb-3">
        WELCOME, {userName.toUpperCase()}
      </h1>
      <p className="text-text-muted max-w-sm mb-8">
        You&apos;re in our early access program. We&apos;ll personally help you get your
        first league live — check what&apos;s next.
      </p>
      <Link href="/create" className="btn btn-primary btn-lg">
        Create your first event
        <ArrowRight className="w-5 h-5" />
      </Link>
    </div>
  )
}
