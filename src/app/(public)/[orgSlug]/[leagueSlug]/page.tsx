import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { createClient } from '@/lib/supabase/server'
import { formatTime } from '@/lib/utils/format'
import { Badge, GameStatusBadge } from '@/components/ui/badge'
import type { League, Organization, GameStatus, PlayerCareerStats } from '@/types/database'

/* ─── Local Types ─────────────────────────────────────────────────────────── */

type OrgSlim = Pick<Organization, 'id' | 'name' | 'slug'>

type LeagueSlim = Pick<
  League,
  | 'id'
  | 'name'
  | 'slug'
  | 'league_type'
  | 'season_start'
  | 'season_end'
  | 'registration_open'
  | 'is_public'
  | 'description'
>

interface DivisionRow {
  id: string
  name: string
}

interface TeamRow {
  id: string
  name: string
  division_id: string
  wins: number
  losses: number
  draws: number
  points_for: number
  points_against: number
}

interface GameRow {
  id: string
  scheduled_at: string
  status: GameStatus
  home_score: number
  away_score: number
  home_team: { id: string; name: string } | null
  away_team: { id: string; name: string } | null
}

type LeaderRow = Pick<
  PlayerCareerStats,
  'player_id' | 'display_name' | 'games_played' | 'total_points' | 'total_rebounds' | 'total_assists'
>

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

function winPct(wins: number, losses: number): string {
  const total = wins + losses
  if (total === 0) return '.000'
  return (wins / total).toFixed(3).replace('0.', '.')
}

function gamesBack(leaderW: number, leaderL: number, teamW: number, teamL: number): string {
  if (leaderW === teamW && leaderL === teamL) return '—'
  const gb = ((leaderW - teamW) + (teamL - leaderL)) / 2
  return gb % 1 === 0 ? gb.toString() : gb.toFixed(1)
}

function sortTeams(teams: TeamRow[]): TeamRow[] {
  return [...teams].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins
    if (a.losses !== b.losses) return a.losses - b.losses
    return (b.points_for - b.points_against) - (a.points_for - a.points_against)
  })
}

function perGame(total: number, gp: number): number {
  if (gp === 0) return 0
  return total / gp
}

/* ─── Metadata ────────────────────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orgSlug: string; leagueSlug: string }>
}): Promise<Metadata> {
  const { orgSlug, leagueSlug } = await params
  const supabase = await createClient()

  const [{ data: orgData }, { data: leagueData }] = await Promise.all([
    supabase.from('organizations').select('name').eq('slug', orgSlug).single(),
    supabase.from('leagues').select('name').eq('slug', leagueSlug).single(),
  ])

  const org    = orgData as { name: string } | null
  const league = leagueData as { name: string } | null

  if (!org || !league) return {}

  return {
    title: `${league.name} — ${org.name} | Tipoff`,
    description: `Schedule, standings, and teams for ${league.name} run by ${org.name}.`,
  }
}

/* ─── Page ────────────────────────────────────────────────────────────────── */

export default async function LeaguePage({
  params,
}: {
  params: Promise<{ orgSlug: string; leagueSlug: string }>
}) {
  const { orgSlug, leagueSlug } = await params
  const supabase = await createClient()

  // 1 — Org
  const { data: orgData } = await supabase
    .from('organizations')
    .select('id, name, slug')
    .eq('slug', orgSlug)
    .single()

  const org = orgData as OrgSlim | null
  if (!org) notFound()

  // 2 — League
  const { data: leagueData } = await supabase
    .from('leagues')
    .select('id, name, slug, league_type, season_start, season_end, registration_open, is_public, description')
    .eq('organization_id', org.id)
    .eq('slug', leagueSlug)
    .single()

  const league = leagueData as LeagueSlim | null
  if (!league || !league.is_public) notFound()

  // 3 — Divisions + games (parallel)
  const [divisionsRes, upcomingRes, recentRes] = await Promise.all([
    supabase
      .from('divisions')
      .select('id, name')
      .eq('league_id', league.id)
      .order('name'),

    supabase
      .from('games')
      .select(`
        id, scheduled_at, status, home_score, away_score,
        home_team:teams!games_home_team_id_fkey(id, name),
        away_team:teams!games_away_team_id_fkey(id, name)
      `)
      .eq('league_id', league.id)
      .in('status', ['scheduled', 'in_progress'])
      .order('scheduled_at', { ascending: true })
      .limit(10),

    supabase
      .from('games')
      .select(`
        id, scheduled_at, status, home_score, away_score,
        home_team:teams!games_home_team_id_fkey(id, name),
        away_team:teams!games_away_team_id_fkey(id, name)
      `)
      .eq('league_id', league.id)
      .eq('status', 'final')
      .order('scheduled_at', { ascending: false })
      .limit(8),
  ])

  const divisions    = (divisionsRes.data ?? []) as DivisionRow[]
  const divisionIds  = divisions.map((d) => d.id)
  const allUpcoming   = (upcomingRes.data ?? []) as unknown as GameRow[]
  const recentGames   = (recentRes.data  ?? []) as unknown as GameRow[]

  const liveGames     = allUpcoming.filter((g) => g.status === 'in_progress')
  const upcomingGames = allUpcoming.filter((g) => g.status === 'scheduled')

  // 4 — Teams
  const { data: teamsData } = await supabase
    .from('teams')
    .select('id, name, division_id, wins, losses, draws, points_for, points_against')
    .in('division_id', divisionIds.length ? divisionIds : ['__none__'])

  const teams = (teamsData ?? []) as TeamRow[]
  const teamIds = teams.map((t) => t.id)

  // 5 — League leaders (team_members → player_ids → career stats)
  let leagueLeaders: LeaderRow[] = []
  if (teamIds.length) {
    const { data: memberData } = await supabase
      .from('team_members')
      .select('player_id')
      .in('team_id', teamIds)
      .is('left_at', null)

    const playerIds = [...new Set((memberData ?? []).map((m: { player_id: string }) => m.player_id))]

    if (playerIds.length) {
      const { data: leadersData } = await supabase
        .from('player_career_stats')
        .select('player_id, display_name, games_played, total_points, total_rebounds, total_assists')
        .in('player_id', playerIds)
        .gt('games_played', 0)

      leagueLeaders = (leadersData ?? []) as LeaderRow[]
    }
  }

  // Group + sort teams by division
  const teamsByDivision = divisions.reduce<Record<string, TeamRow[]>>((acc, div) => {
    acc[div.id] = sortTeams(teams.filter((t) => t.division_id === div.id))
    return acc
  }, {})

  const isTournament   = league.league_type === 'tournament'
  const hasLeaders     = leagueLeaders.length >= 3

  // Pre-sort leaders for each stat category
  const topScorers   = [...leagueLeaders].sort((a, b) => perGame(Number(b.total_points),   Number(b.games_played)) - perGame(Number(a.total_points),   Number(a.games_played))).slice(0, 3)
  const topRebounders = [...leagueLeaders].sort((a, b) => perGame(Number(b.total_rebounds), Number(b.games_played)) - perGame(Number(a.total_rebounds), Number(a.games_played))).slice(0, 3)
  const topAssists   = [...leagueLeaders].sort((a, b) => perGame(Number(b.total_assists),   Number(b.games_played)) - perGame(Number(a.total_assists),   Number(a.games_played))).slice(0, 3)

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-12">

      {/* ── League Header ── */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-text-muted">{org.name}</span>
          <span className="text-text-muted">·</span>
          <Badge variant={isTournament ? 'gold' : 'accent'}>
            {isTournament ? 'Tournament' : 'League'}
          </Badge>
          {league.registration_open && (
            <Badge variant="success">Registration Open</Badge>
          )}
        </div>

        <h1 className="font-display text-5xl md:text-6xl text-text leading-none">
          {league.name.toUpperCase()}
        </h1>

        {(league.season_start || league.season_end) && (
          <p className="text-text-secondary text-sm font-mono">
            {league.season_start ? format(parseISO(league.season_start), 'MMM d, yyyy') : ''}
            {league.season_start && league.season_end ? ' – ' : ''}
            {league.season_end   ? format(parseISO(league.season_end),   'MMM d, yyyy') : ''}
          </p>
        )}

        {league.description && (
          <p className="text-text-muted text-sm max-w-xl">{league.description}</p>
        )}
      </div>

      {/* ── Section Nav ── */}
      <nav className="flex gap-1 border-b border-border sticky top-14 bg-bg/90 backdrop-blur-sm py-2 z-10">
        {[
          { label: 'Schedule', href: '#schedule' },
          ...(!isTournament ? [{ label: 'Standings', href: '#standings' }] : []),
          ...(hasLeaders ? [{ label: 'Leaders', href: '#leaders' }] : []),
          { label: 'Teams', href: '#teams' },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="px-4 py-2 text-sm font-medium text-text-muted hover:text-text transition-colors rounded-lg hover:bg-surface-2"
          >
            {item.label}
          </a>
        ))}
      </nav>

      {/* ── Schedule ── */}
      <section id="schedule" className="scroll-mt-28 space-y-6">
        <h2 className="font-display text-2xl text-text">SCHEDULE</h2>

        {liveGames.length === 0 && upcomingGames.length === 0 && recentGames.length === 0 ? (
          <p className="text-text-muted text-sm">No games scheduled yet.</p>
        ) : (
          <div className="space-y-8">
            {liveGames.length > 0 && (
              <div className="space-y-2">
                <p className="section-eyebrow flex items-center gap-2">
                  <span className="live-dot" />
                  Live Now
                </p>
                {liveGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    showScore
                    href={`/${orgSlug}/${leagueSlug}/games/${game.id}`}
                  />
                ))}
              </div>
            )}
            {upcomingGames.length > 0 && (
              <div className="space-y-2">
                <p className="section-eyebrow">Upcoming</p>
                {upcomingGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    href={`/${orgSlug}/${leagueSlug}/games/${game.id}`}
                  />
                ))}
              </div>
            )}
            {recentGames.length > 0 && (
              <div className="space-y-2">
                <p className="section-eyebrow">Recent Results</p>
                {recentGames.map((game) => (
                  <GameCard
                    key={game.id}
                    game={game}
                    showScore
                    href={`/${orgSlug}/${leagueSlug}/games/${game.id}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* ── Standings (league only) ── */}
      {!isTournament && (
        <section id="standings" className="scroll-mt-28 space-y-6">
          <h2 className="font-display text-2xl text-text">STANDINGS</h2>

          {teams.length === 0 ? (
            <p className="text-text-muted text-sm">Standings will appear once teams are added.</p>
          ) : (
            <div className="space-y-8">
              {divisions.map((div) => {
                const divTeams = teamsByDivision[div.id] ?? []
                if (divTeams.length === 0) return null
                const leader = divTeams[0]

                return (
                  <div key={div.id} className="space-y-2">
                    {divisions.length > 1 && (
                      <p className="section-eyebrow">{div.name}</p>
                    )}
                    <div className="bg-surface border border-border rounded-xl overflow-hidden">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left px-4 py-2.5 text-xs text-text-muted font-medium w-8">#</th>
                            <th className="text-left px-2 py-2.5 text-xs text-text-muted font-medium">Team</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium">W</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium">L</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden sm:table-cell">PCT</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden sm:table-cell">GB</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden md:table-cell">PF</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden md:table-cell">PA</th>
                          </tr>
                        </thead>
                        <tbody>
                          {divTeams.map((team, i) => (
                            <tr
                              key={team.id}
                              className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors"
                            >
                              <td className="px-4 py-3 text-xs text-text-muted font-mono">{i + 1}</td>
                              <td className="px-2 py-3">
                                <Link
                                  href={`/${orgSlug}/${leagueSlug}/teams/${team.id}`}
                                  className="font-semibold text-text hover:text-accent transition-colors"
                                >
                                  {team.name}
                                </Link>
                              </td>
                              <td className="px-3 py-3 text-center font-display text-xl text-text leading-none">{team.wins}</td>
                              <td className="px-3 py-3 text-center font-display text-xl text-text-secondary leading-none">{team.losses}</td>
                              <td className="px-3 py-3 text-center text-xs text-text-secondary font-mono hidden sm:table-cell">
                                {winPct(team.wins, team.losses)}
                              </td>
                              <td className="px-3 py-3 text-center text-xs text-text-muted font-mono hidden sm:table-cell">
                                {gamesBack(leader.wins, leader.losses, team.wins, team.losses)}
                              </td>
                              <td className="px-3 py-3 text-center text-xs text-text-muted font-mono hidden md:table-cell">
                                {team.points_for}
                              </td>
                              <td className="px-3 py-3 text-center text-xs text-text-muted font-mono hidden md:table-cell">
                                {team.points_against}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* ── League Leaders ── */}
      {hasLeaders && (
        <section id="leaders" className="scroll-mt-28 space-y-6">
          <h2 className="font-display text-2xl text-text">LEAGUE LEADERS</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { label: 'Points',   avgLabel: 'PPG', rows: topScorers,    key: 'total_points'   as const },
              { label: 'Rebounds', avgLabel: 'RPG', rows: topRebounders, key: 'total_rebounds' as const },
              { label: 'Assists',  avgLabel: 'APG', rows: topAssists,    key: 'total_assists'  as const },
            ].map(({ label, avgLabel, rows, key }) => (
              <div key={label} className="bg-surface border border-border rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                  <p className="text-xs font-semibold text-text-muted uppercase tracking-widest">{label}</p>
                  <span className="text-xs text-text-muted font-mono">{avgLabel}</span>
                </div>
                <div className="divide-y divide-border">
                  {rows.map((player, idx) => {
                    const gp  = Number(player.games_played)
                    const avg = gp > 0 ? (Number(player[key]) / gp).toFixed(1) : '0.0'
                    return (
                      <Link key={player.player_id} href={`/players/${player.player_id}`}>
                        <div className="px-4 py-3 flex items-center gap-3 hover:bg-surface-2 transition-colors">
                          <span className={`font-display text-lg leading-none w-5 flex-shrink-0 ${
                            idx === 0 ? 'text-accent' : 'text-text-muted'
                          }`}>
                            {idx + 1}
                          </span>
                          <span className="flex-1 text-sm font-medium text-text truncate">
                            {player.display_name}
                          </span>
                          <span className={`font-display text-2xl leading-none ${
                            idx === 0 ? 'text-accent' : 'text-text'
                          }`}>
                            {avg}
                          </span>
                        </div>
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Teams ── */}
      <section id="teams" className="scroll-mt-28 space-y-4">
        <h2 className="font-display text-2xl text-text">TEAMS</h2>

        {teams.length === 0 ? (
          <p className="text-text-muted text-sm">No teams added yet.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {teams.map((team) => (
              <Link
                key={team.id}
                href={`/${orgSlug}/${leagueSlug}/teams/${team.id}`}
                className="bg-surface border border-border hover:border-border-2 hover:bg-surface-2 rounded-xl p-4 space-y-1 transition-colors group"
              >
                <p className="font-semibold text-text text-sm leading-snug group-hover:text-accent transition-colors">
                  {team.name}
                </p>
                <p className="font-display text-xl text-text-secondary leading-none">
                  {team.wins}–{team.losses}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

    </div>
  )
}

/* ─── Game Card ───────────────────────────────────────────────────────────── */

function GameCard({
  game,
  showScore = false,
  href,
}: {
  game: GameRow
  showScore?: boolean
  href?: string
}) {
  const isLive = game.status === 'in_progress'
  const d      = parseISO(game.scheduled_at)

  const inner = (
    <div className="bg-surface border border-border rounded-xl px-4 py-3 flex items-center gap-4 transition-colors hover:border-border-2 hover:bg-surface-2">

      {/* Day / date callout */}
      <div className="flex-shrink-0 w-10 text-center">
        <p className="text-xs text-text-muted uppercase font-mono tracking-wider leading-none">
          {format(d, 'EEE')}
        </p>
        <p className="font-display text-2xl text-text leading-none mt-0.5">
          {format(d, 'd')}
        </p>
      </div>

      <div className="w-px h-8 bg-border flex-shrink-0" />

      {/* Match info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {isLive && <span className="live-dot flex-shrink-0" />}
          <p className="text-sm font-medium text-text truncate">
            {game.home_team?.name ?? 'TBD'}
            <span className="text-text-muted mx-1.5 font-normal">vs</span>
            {game.away_team?.name ?? 'TBD'}
          </p>
        </div>
        <p className="text-xs text-text-muted mt-0.5">
          {formatTime(game.scheduled_at)}
        </p>
      </div>

      {/* Score / badge */}
      <div className="flex items-center gap-3 flex-shrink-0">
        {(isLive || showScore) && (
          <span className="font-display text-xl text-accent leading-none">
            {game.home_score}–{game.away_score}
          </span>
        )}
        <GameStatusBadge status={game.status} />
      </div>

    </div>
  )

  return href ? <Link href={href}>{inner}</Link> : inner
}
