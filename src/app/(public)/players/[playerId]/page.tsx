import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { formatShortDate } from '@/lib/utils/format'
import { Badge } from '@/components/ui/badge'
import type { GameStatus, PlayerCareerStats } from '@/types/database'

/* ─── Types ───────────────────────────────────────────────────────────────── */

interface PlayerDetail {
  id: string
  full_name: string
  display_name: string | null
  position: string | null
  bio: string | null
}

interface MembershipRow {
  jersey_number: number | null
  teams: {
    id: string
    name: string
    wins: number
    losses: number
    divisions: {
      name: string
      leagues: {
        id: string
        name: string
        slug: string
        organizations: { slug: string }
      }
    }
  } | null
}

interface RecentGame {
  id: string
  scheduled_at: string
  status: GameStatus
  home_score: number
  away_score: number
  home_team_id: string | null
  away_team_id: string | null
  home_team: { id: string; name: string } | null
  away_team: { id: string; name: string } | null
}

type GameEventLite = { game_id: string; event_type: string }

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

function avg(total: number, games: number, decimals = 1) {
  if (games === 0) return '—'
  return (total / games).toFixed(decimals)
}

function pct(made: number, attempted: number) {
  if (attempted === 0) return '—'
  return ((made / attempted) * 100).toFixed(0) + '%'
}

/** Compute a player's box-line for a single game from raw event rows */
function computeGameStats(events: GameEventLite[], gameId: string) {
  const g = events.filter((e) => e.game_id === gameId)
  return {
    pts: g.filter((e) => e.event_type === 'made_2').length * 2
       + g.filter((e) => e.event_type === 'made_3').length * 3
       + g.filter((e) => e.event_type === 'made_ft').length,
    reb: g.filter((e) => e.event_type === 'rebound_off' || e.event_type === 'rebound_def').length,
    ast: g.filter((e) => e.event_type === 'assist').length,
    stl: g.filter((e) => e.event_type === 'steal').length,
  }
}

/* ─── Metadata ────────────────────────────────────────────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ playerId: string }>
}): Promise<Metadata> {
  const { playerId } = await params
  const supabase = await createClient()
  const { data } = await supabase.from('players').select('full_name, display_name').eq('id', playerId).single()
  const p = data as { full_name: string; display_name: string | null } | null
  if (!p) return {}
  const name = p.display_name ?? p.full_name
  return {
    title: `${name} | Tipoff`,
    description: `Career stats and game history for ${name}.`,
  }
}

/* ─── Page ────────────────────────────────────────────────────────────────── */

export default async function PlayerProfilePage({
  params,
}: {
  params: Promise<{ playerId: string }>
}) {
  const { playerId } = await params
  const supabase = await createClient()

  // Step 1: player, membership, career stats, and all game events (for stats + career best)
  const [playerRes, memberRes, careerRes, eventGamesRes] = await Promise.all([
    supabase
      .from('players')
      .select('id, full_name, display_name, position, bio')
      .eq('id', playerId)
      .single(),

    supabase
      .from('team_members')
      .select(`
        jersey_number,
        teams:teams!team_members_team_id_fkey(
          id, name, wins, losses,
          divisions:divisions!teams_division_id_fkey(
            name,
            leagues:leagues!divisions_league_id_fkey(
              id, name, slug,
              organizations:organizations!leagues_organization_id_fkey(slug)
            )
          )
        )
      `)
      .eq('player_id', playerId)
      .is('left_at', null)
      .limit(1)
      .single(),

    supabase
      .from('player_career_stats')
      .select('*')
      .eq('player_id', playerId)
      .single(),

    // Fetch event_type too — we'll use it for per-game stats and career best
    supabase
      .from('game_events')
      .select('game_id, event_type')
      .eq('player_id', playerId)
      .order('entered_at', { ascending: false }),
  ])

  const player = playerRes.data as PlayerDetail | null
  if (!player) notFound()

  const membership = memberRes.data as MembershipRow | null
  const career     = careerRes.data as PlayerCareerStats | null
  const allEvents  = (eventGamesRes.data ?? []) as GameEventLite[]

  // Deduplicate game IDs (most recent first), take 6 for recent games
  const gameIds = [...new Set(allEvents.map((e) => e.game_id))].slice(0, 6)

  // Step 2: fetch recent game rows
  const recentGames: RecentGame[] = gameIds.length
    ? await supabase
        .from('games')
        .select(`
          id, scheduled_at, status, home_score, away_score,
          home_team_id, away_team_id,
          home_team:teams!games_home_team_id_fkey(id, name),
          away_team:teams!games_away_team_id_fkey(id, name)
        `)
        .in('id', gameIds)
        .order('scheduled_at', { ascending: false })
        .then((r) => (r.data ?? []) as unknown as RecentGame[])
    : []

  // Per-game stats from events already fetched
  const gameStatsMap: Record<string, { pts: number; reb: number; ast: number; stl: number }> = {}
  for (const game of recentGames) {
    gameStatsMap[game.id] = computeGameStats(allEvents, game.id)
  }

  // Career best single-game points (across all games, not just recent 6)
  const allGameIds = [...new Set(allEvents.map((e) => e.game_id))]
  let careerBestPts = 0
  for (const gid of allGameIds) {
    const { pts } = computeGameStats(allEvents, gid)
    if (pts > careerBestPts) careerBestPts = pts
  }

  const displayName = player.display_name ?? player.full_name
  const team        = membership?.teams ?? null
  const league      = team?.divisions?.leagues ?? null
  const orgSlug     = league?.organizations?.slug ?? null
  const gamesPlayed = Number(career?.games_played ?? 0)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 space-y-10">

      {/* Back link */}
      {team && orgSlug && league && (
        <Link
          href={`/${orgSlug}/${league.slug}/teams/${team.id}`}
          className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text transition-colors"
        >
          ← {team.name}
        </Link>
      )}

      {/* ── Player Header ── */}
      <div className="flex items-start gap-5">
        {/* Avatar */}
        <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center flex-shrink-0">
          <span className="font-display text-accent text-3xl md:text-4xl leading-none">
            {displayName.charAt(0)}
          </span>
        </div>

        <div className="space-y-2 min-w-0 flex-1">
          <h1 className="font-display text-4xl md:text-6xl text-text leading-none">
            {displayName.toUpperCase()}
          </h1>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Position + jersey grouped so they never split across lines */}
            {(player.position || membership?.jersey_number != null) && (
              <span className="inline-flex items-center gap-1.5 flex-shrink-0">
                {player.position && <Badge variant="accent">{player.position}</Badge>}
                {membership?.jersey_number != null && (
                  <span className="text-sm text-text-muted font-mono">#{membership.jersey_number}</span>
                )}
              </span>
            )}
            {team && league && orgSlug && (
              <>
                <span className="text-text-muted/40">·</span>
                <Link
                  href={`/${orgSlug}/${league.slug}/teams/${team.id}`}
                  className="text-sm text-text-secondary hover:text-accent transition-colors font-medium"
                >
                  {team.name}
                </Link>
                <span className="text-text-muted/40">·</span>
                <Link
                  href={`/${orgSlug}/${league.slug}`}
                  className="text-sm text-text-muted hover:text-text transition-colors"
                >
                  {league.name}
                </Link>
              </>
            )}
          </div>
          {/* Team record */}
          {team && (
            <p className="text-xs text-text-muted font-mono">
              Team record: {team.wins}–{team.losses}
            </p>
          )}
        </div>
      </div>

      {/* ── Season Stats ── */}
      {career && gamesPlayed > 0 ? (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex items-baseline gap-3">
              <h2 className="font-display text-2xl text-text">THIS SEASON</h2>
              <span className="text-xs text-text-muted">{gamesPlayed} GP</span>
            </div>
            {careerBestPts > 0 && (
              <span className="text-xs text-text-muted font-mono">
                Season best: <span className="text-accent font-semibold">{careerBestPts} PTS</span>
              </span>
            )}
          </div>

          {/* Big 4 averages */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'PPG', value: avg(Number(career.total_points), gamesPlayed),   accent: true },
              { label: 'RPG', value: avg(Number(career.total_rebounds), gamesPlayed), accent: false },
              { label: 'APG', value: avg(Number(career.total_assists), gamesPlayed),  accent: false },
              { label: 'SPG', value: avg(Number(career.total_steals), gamesPlayed),   accent: false },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`bg-surface border rounded-xl p-4 text-center ${
                  stat.accent ? 'border-accent/30' : 'border-border'
                }`}
              >
                <div className={`font-display text-4xl leading-none ${stat.accent ? 'text-accent' : 'text-text'}`}>
                  {stat.value}
                </div>
                <div className="text-xs text-text-muted uppercase tracking-widest mt-1.5 font-display">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>

          {/* Shooting splits */}
          <div className="bg-surface border border-border rounded-xl px-5 py-4 flex items-center gap-6 flex-wrap">
            {[
              {
                label: 'FG%',
                value: pct(Number(career.fg_made), Number(career.fg_attempted)),
                made: Number(career.fg_made),
                att: Number(career.fg_attempted),
              },
              {
                label: '3PT%',
                value: pct(Number(career.three_made), Number(career.three_attempted)),
                made: Number(career.three_made),
                att: Number(career.three_attempted),
              },
              {
                label: 'FT%',
                value: pct(Number(career.ft_made), Number(career.ft_attempted)),
                made: Number(career.ft_made),
                att: Number(career.ft_attempted),
              },
            ].map((split, i) => (
              <div key={split.label} className="flex items-center gap-6">
                {i > 0 && <div className="w-px h-8 bg-border flex-shrink-0" />}
                <div className="text-center">
                  <p className="font-display text-2xl text-text leading-none">{split.value}</p>
                  <p className="text-xs text-text-muted mt-0.5">{split.label}</p>
                  <p className="text-xs text-text-muted font-mono opacity-60">
                    {split.made}/{split.att}
                  </p>
                </div>
              </div>
            ))}
            {Number(career.total_blocks) > 0 && (
              <>
                <div className="w-px h-8 bg-border flex-shrink-0" />
                <div className="text-center">
                  <p className="font-display text-2xl text-text leading-none">
                    {avg(Number(career.total_blocks), gamesPlayed)}
                  </p>
                  <p className="text-xs text-text-muted mt-0.5">BPG</p>
                </div>
              </>
            )}
          </div>
        </section>
      ) : (
        <div className="bg-surface border border-border border-dashed rounded-xl p-8 text-center">
          <p className="text-text-muted text-sm">No stats recorded yet this season.</p>
        </div>
      )}

      {/* ── Recent Games ── */}
      {recentGames.length > 0 && team && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl text-text">RECENT GAMES</h2>
          <div className="space-y-2">
            {recentGames.map((game) => {
              const isHome    = game.home_team_id === team.id
              const opponent  = isHome ? game.away_team : game.home_team
              const myScore   = isHome ? game.home_score : game.away_score
              const oppScore  = isHome ? game.away_score : game.home_score
              const isFinal   = game.status === 'final'
              const won       = isFinal && myScore > oppScore
              const playerGs  = gameStatsMap[game.id]

              return (
                <Link
                  key={game.id}
                  href={orgSlug && league ? `/${orgSlug}/${league.slug}/games/${game.id}` : '#'}
                >
                  <div className="bg-surface border border-border hover:border-border-2 hover:bg-surface-2 rounded-xl px-4 py-3 transition-colors">
                    <div className="flex items-center gap-3">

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

                      {/* Opponent + date */}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-text truncate">
                          <span className="text-text-muted text-xs mr-1.5">{isHome ? 'vs' : '@'}</span>
                          {opponent?.name ?? 'TBD'}
                        </p>
                        <p className="text-xs text-text-muted mt-0.5">
                          {formatShortDate(game.scheduled_at)}
                        </p>
                      </div>

                      {/* Player's stat line for this game */}
                      {playerGs && (playerGs.pts > 0 || playerGs.reb > 0 || playerGs.ast > 0) && (
                        <div className="flex items-center gap-2 text-xs font-mono flex-shrink-0 hidden sm:flex">
                          <span className="text-text font-semibold">{playerGs.pts} PTS</span>
                          <span className="text-text-muted">·</span>
                          <span className="text-text-muted">{playerGs.reb} REB</span>
                          <span className="text-text-muted">·</span>
                          <span className="text-text-muted">{playerGs.ast} AST</span>
                        </div>
                      )}

                      {/* Final score */}
                      {isFinal && (
                        <div className="text-right flex-shrink-0">
                          <span className={`font-display text-xl leading-none ${won ? 'text-success' : 'text-text-secondary'}`}>
                            {myScore}–{oppScore}
                          </span>
                        </div>
                      )}

                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

    </div>
  )
}
