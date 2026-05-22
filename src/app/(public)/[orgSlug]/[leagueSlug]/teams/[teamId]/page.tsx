import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatGameDateTime } from '@/lib/utils/format'
import { GameStatusBadge } from '@/components/ui/badge'
import type { GameStatus, PlayerCareerStats } from '@/types/database'

/* ─── Types ───────────────────────────────────────────────────────────────── */

interface TeamDetail {
  id: string
  name: string
  wins: number
  losses: number
  points_for: number
  points_against: number
  division: {
    id: string
    name: string
    league: { id: string; name: string; slug: string; organization: { slug: string } }
  } | null
}

interface RosterRow {
  jersey_number: number | null
  is_starter: boolean
  players: {
    id: string
    full_name: string
    display_name: string | null
    position: string | null
  } | null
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

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

function winPct(wins: number, losses: number) {
  const total = wins + losses
  if (total === 0) return '.000'
  return (wins / total).toFixed(3).replace('0.', '.')
}

function avg1(total: number, games: number): string {
  if (games === 0) return '—'
  return (total / games).toFixed(1)
}

/* ─── Page ────────────────────────────────────────────────────────────────── */

export default async function TeamPage({
  params,
}: {
  params: Promise<{ orgSlug: string; leagueSlug: string; teamId: string }>
}) {
  const { orgSlug, leagueSlug, teamId } = await params
  const supabase = await createClient()

  const [teamRes, rosterRes, gamesRes] = await Promise.all([
    supabase
      .from('teams')
      .select(`
        id, name, wins, losses, points_for, points_against,
        division:divisions!teams_division_id_fkey(
          id, name,
          league:leagues!divisions_league_id_fkey(
            id, name, slug,
            organization:organizations!leagues_organization_id_fkey(slug)
          )
        )
      `)
      .eq('id', teamId)
      .single(),

    supabase
      .from('team_members')
      .select('jersey_number, is_starter, players(id, full_name, display_name, position)')
      .eq('team_id', teamId)
      .is('left_at', null)
      .order('jersey_number', { ascending: true }),

    supabase
      .from('games')
      .select(`
        id, scheduled_at, status, home_score, away_score,
        home_team:teams!games_home_team_id_fkey(id, name),
        away_team:teams!games_away_team_id_fkey(id, name)
      `)
      .or(`home_team_id.eq.${teamId},away_team_id.eq.${teamId}`)
      .order('scheduled_at', { ascending: false })
      .limit(8),
  ])

  const team = teamRes.data as TeamDetail | null
  if (!team) notFound()

  const roster = (rosterRes.data ?? []) as unknown as RosterRow[]
  const games  = (gamesRes.data  ?? []) as unknown as GameRow[]

  // Fetch career stats for players on this roster (second-step query)
  const rosterPlayerIds = roster.map((m) => m.players?.id).filter(Boolean) as string[]
  const careerStatsMap: Record<string, PlayerCareerStats> = {}
  if (rosterPlayerIds.length) {
    const { data: statsData } = await supabase
      .from('player_career_stats')
      .select('*')
      .in('player_id', rosterPlayerIds)
    for (const stat of (statsData ?? []) as PlayerCareerStats[]) {
      careerStatsMap[stat.player_id] = stat
    }
  }

  const leagueName         = team.division?.league?.name ?? leagueSlug
  const backHref           = `/${orgSlug}/${leagueSlug}`
  const leagueSlugFromData = team.division?.league?.slug ?? leagueSlug

  const upcomingGames = games.filter((g) => g.status === 'scheduled' || g.status === 'in_progress')
  const recentGames   = games.filter((g) => g.status === 'final' || g.status === 'forfeited')

  const gamesPlayed = team.wins + team.losses
  const ppg         = avg1(team.points_for, gamesPlayed)
  const papg        = avg1(team.points_against, gamesPlayed)
  const diff        = team.points_for - team.points_against

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-10">

      {/* Breadcrumb */}
      <Link
        href={backHref}
        className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        {leagueName}
      </Link>

      {/* ── Team Header ── */}
      <div className="space-y-2">
        <h1 className="font-display text-5xl md:text-6xl text-text leading-none">
          {team.name.toUpperCase()}
        </h1>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="font-display text-2xl text-text-secondary leading-none">
            {team.wins}–{team.losses}
          </span>
          <span className="text-text-muted text-sm font-mono">
            {winPct(team.wins, team.losses)} PCT
          </span>
          {team.division && (
            <>
              <span className="text-border-2">·</span>
              <span className="text-sm text-text-muted">{team.division.name}</span>
            </>
          )}
        </div>
      </div>

      {/* ── Team Stats Bar ── */}
      {gamesPlayed > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-surface border border-border rounded-xl p-4 text-center">
            <div className="font-display text-3xl md:text-4xl text-accent leading-none">{ppg}</div>
            <div className="text-xs text-text-muted mt-1.5 uppercase tracking-wider font-medium">PPG</div>
          </div>
          <div className="bg-surface border border-border rounded-xl p-4 text-center">
            <div className="font-display text-3xl md:text-4xl text-text-secondary leading-none">{papg}</div>
            <div className="text-xs text-text-muted mt-1.5 uppercase tracking-wider font-medium">OPP PPG</div>
          </div>
          <div className="bg-surface border border-border rounded-xl p-4 text-center">
            <div className={`font-display text-3xl md:text-4xl leading-none ${
              diff > 0 ? 'text-success' : diff < 0 ? 'text-error' : 'text-text-muted'
            }`}>
              {diff > 0 ? `+${diff}` : diff}
            </div>
            <div className="text-xs text-text-muted mt-1.5 uppercase tracking-wider font-medium">DIFF</div>
          </div>
        </div>
      )}

      {/* ── Roster ── */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl text-text">ROSTER</h2>

        {roster.length === 0 ? (
          <p className="text-text-muted text-sm">No players added yet.</p>
        ) : (
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-center px-4 py-2.5 text-xs text-text-muted font-medium w-14">#</th>
                  <th className="text-left px-3 py-2.5 text-xs text-text-muted font-medium">Player</th>
                  <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden sm:table-cell w-14">POS</th>
                  <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden md:table-cell w-14">PPG</th>
                  <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden md:table-cell w-14">RPG</th>
                  <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden md:table-cell w-14">APG</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((member, i) => {
                  const player = member.players
                  const name   = player?.display_name ?? player?.full_name ?? 'Unknown'
                  const stats  = player?.id ? careerStatsMap[player.id] : null
                  const gp     = Number(stats?.games_played ?? 0)

                  return (
                    <tr key={i} className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors">
                      {/* Jersey number chip */}
                      <td className="px-4 py-3 text-center">
                        {member.jersey_number != null ? (
                          <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-accent/10 border border-accent/20">
                            <span className="font-display text-sm text-accent leading-none">
                              {member.jersey_number}
                            </span>
                          </div>
                        ) : (
                          <span className="text-text-muted font-mono text-xs">—</span>
                        )}
                      </td>

                      {/* Name */}
                      <td className="px-3 py-3">
                        {player?.id ? (
                          <Link
                            href={`/players/${player.id}`}
                            className="font-semibold text-text hover:text-accent transition-colors"
                          >
                            {name}
                          </Link>
                        ) : (
                          <span className="font-semibold text-text">{name}</span>
                        )}
                        {member.is_starter && (
                          <span className="ml-2 text-xs text-accent font-medium">Starter</span>
                        )}
                      </td>

                      {/* Position */}
                      <td className="px-3 py-3 text-center text-xs text-text-muted hidden sm:table-cell">
                        {player?.position ?? '—'}
                      </td>

                      {/* PPG */}
                      <td className="px-3 py-3 text-center font-mono text-sm text-text hidden md:table-cell">
                        {gp > 0 ? avg1(Number(stats?.total_points ?? 0), gp) : '—'}
                      </td>

                      {/* RPG */}
                      <td className="px-3 py-3 text-center font-mono text-sm text-text-secondary hidden md:table-cell">
                        {gp > 0 ? avg1(Number(stats?.total_rebounds ?? 0), gp) : '—'}
                      </td>

                      {/* APG */}
                      <td className="px-3 py-3 text-center font-mono text-sm text-text-secondary hidden md:table-cell">
                        {gp > 0 ? avg1(Number(stats?.total_assists ?? 0), gp) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* ── Games ── */}
      <section className="space-y-4">
        <h2 className="font-display text-2xl text-text">GAMES</h2>

        {games.length === 0 ? (
          <p className="text-text-muted text-sm">No games scheduled yet.</p>
        ) : (
          <div className="space-y-6">
            {upcomingGames.length > 0 && (
              <div className="space-y-2">
                <p className="section-eyebrow">Upcoming</p>
                {upcomingGames.map((game) => (
                  <TeamGameCard
                    key={game.id}
                    game={game}
                    teamId={teamId}
                    href={`/${orgSlug}/${leagueSlugFromData}/games/${game.id}`}
                  />
                ))}
              </div>
            )}
            {recentGames.length > 0 && (
              <div className="space-y-2">
                <p className="section-eyebrow">Results</p>
                {recentGames.map((game) => (
                  <TeamGameCard
                    key={game.id}
                    game={game}
                    teamId={teamId}
                    href={`/${orgSlug}/${leagueSlugFromData}/games/${game.id}`}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </section>

    </div>
  )
}

/* ─── Team Game Card ──────────────────────────────────────────────────────── */

function TeamGameCard({
  game,
  teamId,
  href,
}: {
  game: GameRow
  teamId: string
  href: string
}) {
  const isHome   = game.home_team?.id === teamId
  const opponent = isHome ? game.away_team : game.home_team
  const myScore  = isHome ? game.home_score : game.away_score
  const oppScore = isHome ? game.away_score : game.home_score
  const isFinal  = game.status === 'final'
  const isLive   = game.status === 'in_progress'
  const won      = isFinal && myScore > oppScore

  return (
    <Link href={href}>
      <div className="bg-surface border border-border hover:border-border-2 hover:bg-surface-2 rounded-xl px-4 py-3 flex items-center gap-3 transition-colors">

        {/* W/L pill */}
        {isFinal && (
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
            won ? 'bg-success/15' : 'bg-surface-2'
          }`}>
            <span className={`font-display text-xs leading-none ${won ? 'text-success' : 'text-text-muted'}`}>
              {won ? 'W' : 'L'}
            </span>
          </div>
        )}

        {/* Game info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {isLive && <span className="live-dot flex-shrink-0" />}
            <p className="text-sm font-medium text-text truncate">
              <span className="text-text-muted text-xs mr-1.5">{isHome ? 'vs' : '@'}</span>
              {opponent?.name ?? 'TBD'}
            </p>
          </div>
          <p className="text-xs text-text-muted mt-0.5">
            {formatGameDateTime(game.scheduled_at)}
          </p>
        </div>

        {/* Score + badge */}
        <div className="flex items-center gap-3 flex-shrink-0">
          {(isFinal || isLive) && (
            <span className={`font-display text-xl leading-none ${
              won ? 'text-success' : isFinal ? 'text-text-secondary' : 'text-accent'
            }`}>
              {myScore}–{oppScore}
            </span>
          )}
          {!isFinal && <GameStatusBadge status={game.status} />}
        </div>

      </div>
    </Link>
  )
}
