import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatGameDateTime } from '@/lib/utils/format'
import { GameStatusBadge } from '@/components/ui/badge'
import type { GameStatus } from '@/types/database'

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

function winPct(wins: number, losses: number) {
  const total = wins + losses
  if (total === 0) return '.000'
  return (wins / total).toFixed(3).replace('0.', '.')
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

  const leagueName = team.division?.league?.name ?? leagueSlug
  const backHref   = `/${orgSlug}/${leagueSlug}`
  const leagueSlugFromData = team.division?.league?.slug ?? leagueSlug

  const upcomingGames = games.filter((g) => g.status === 'scheduled' || g.status === 'in_progress')
  const recentGames   = games.filter((g) => g.status === 'final' || g.status === 'forfeited')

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
                  <th className="text-center px-4 py-2.5 text-xs text-text-muted font-medium w-12">#</th>
                  <th className="text-left px-3 py-2.5 text-xs text-text-muted font-medium">Player</th>
                  <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden sm:table-cell">Position</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((member, i) => {
                  const player = member.players
                  const name = player?.display_name ?? player?.full_name ?? 'Unknown'
                  return (
                    <tr key={i} className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors">
                      <td className="px-4 py-3 text-center font-mono text-sm text-text-muted">
                        {member.jersey_number != null ? `#${member.jersey_number}` : '—'}
                      </td>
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
                      <td className="px-3 py-3 text-center text-xs text-text-muted hidden sm:table-cell">
                        {player?.position ?? '—'}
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
  const isHome    = game.home_team?.id === teamId
  const opponent  = isHome ? game.away_team : game.home_team
  const myScore   = isHome ? game.home_score : game.away_score
  const oppScore  = isHome ? game.away_score : game.home_score
  const isFinal   = game.status === 'final'
  const isLive    = game.status === 'in_progress'
  const won       = isFinal && myScore > oppScore

  return (
    <Link href={href}>
      <div className="bg-surface border border-border hover:border-border-2 hover:bg-surface-2 rounded-xl px-4 py-3 flex items-center justify-between gap-4 transition-colors">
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

        <div className="flex items-center gap-3 flex-shrink-0">
          {(isFinal || isLive) && (
            <div className="text-right">
              <span
                className={`font-display text-xl leading-none ${
                  won ? 'text-success' : isFinal ? 'text-text-secondary' : 'text-accent'
                }`}
              >
                {myScore}–{oppScore}
              </span>
              {isFinal && (
                <p className="text-xs text-text-muted">{won ? 'W' : 'L'}</p>
              )}
            </div>
          )}
          <GameStatusBadge status={game.status} />
        </div>
      </div>
    </Link>
  )
}
