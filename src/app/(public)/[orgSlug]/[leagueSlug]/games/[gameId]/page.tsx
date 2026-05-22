import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { formatGameDateTime } from '@/lib/utils/format'
import { GameStatusBadge } from '@/components/ui/badge'
import type { GameStatus, BoxScoreRow } from '@/types/database'

/* ─── Types ───────────────────────────────────────────────────────────────── */

interface GameDetail {
  id: string
  scheduled_at: string
  status: GameStatus
  home_score: number
  away_score: number
  home_team_id: string | null
  away_team_id: string | null
  current_quarter: number
  home_q1: number; home_q2: number; home_q3: number; home_q4: number; home_ot: number | null
  away_q1: number; away_q2: number; away_q3: number; away_q4: number; away_ot: number | null
  home_team: { id: string; name: string } | null
  away_team: { id: string; name: string } | null
  league: { id: string; name: string; slug: string; quarter_count: number } | null
}

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

function pct(made: number, attempted: number) {
  if (attempted === 0) return '--'
  return ((made / attempted) * 100).toFixed(0) + '%'
}

/* ─── Page ────────────────────────────────────────────────────────────────── */

export default async function GameDetailPage({
  params,
}: {
  params: Promise<{ orgSlug: string; leagueSlug: string; gameId: string }>
}) {
  const { orgSlug, leagueSlug, gameId } = await params
  const supabase = await createClient()

  const [gameRes, boxRes, recapRes] = await Promise.all([
    supabase
      .from('games')
      .select(`
        id, scheduled_at, status, home_score, away_score,
        home_team_id, away_team_id, current_quarter,
        home_q1, home_q2, home_q3, home_q4, home_ot,
        away_q1, away_q2, away_q3, away_q4, away_ot,
        home_team:teams!games_home_team_id_fkey(id, name),
        away_team:teams!games_away_team_id_fkey(id, name),
        league:leagues!games_league_id_fkey(id, name, slug, quarter_count)
      `)
      .eq('id', gameId)
      .single(),

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase.rpc as any)('get_box_score', { p_game_id: gameId }),

    supabase
      .from('game_recaps')
      .select('headline, subhead, body, star_player_id')
      .eq('game_id', gameId)
      .eq('published', true)
      .single(),
  ])

  const game = gameRes.data as GameDetail | null
  if (!game || !game.league) notFound()

  const boxScore = (boxRes.data ?? []) as BoxScoreRow[]
  const recap = recapRes.data as {
    headline: string | null
    subhead: string | null
    body: string | null
    star_player_id: string | null
  } | null
  const homeStats = boxScore.filter((r) => r.team_id === game.home_team_id)
  const awayStats = boxScore.filter((r) => r.team_id === game.away_team_id)

  const isFinal     = game.status === 'final'
  const isLive      = game.status === 'in_progress'
  const hasScore    = isFinal || isLive
  const hasBoxScore = boxScore.length > 0

  const quarters = Array.from({ length: game.league.quarter_count }, (_, i) => i + 1)

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-10">

      {/* Breadcrumb */}
      <Link
        href={`/${orgSlug}/${leagueSlug}`}
        className="inline-flex items-center gap-1 text-sm text-text-muted hover:text-text transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
        {game.league.name}
      </Link>

      {/* ── Score Hero ── */}
      <div className="text-center space-y-4">
        <GameStatusBadge status={game.status} />

        <div className="flex items-center justify-center gap-6 md:gap-12">
          {/* Home */}
          <div className="flex-1 text-right space-y-1">
            <p className="font-display text-2xl md:text-4xl text-text leading-none">
              {game.home_team?.name ?? 'TBD'}
            </p>
            <p className="text-xs text-text-muted uppercase tracking-wide">Home</p>
          </div>

          {/* Score / vs */}
          <div className="flex-shrink-0">
            {hasScore ? (
              <p className="font-display text-5xl md:text-7xl text-accent leading-none tabular-nums">
                {game.home_score}
                <span className="text-text-muted mx-2 text-3xl md:text-5xl">–</span>
                {game.away_score}
              </p>
            ) : (
              <p className="font-display text-3xl text-text-muted">VS</p>
            )}
          </div>

          {/* Away */}
          <div className="flex-1 text-left space-y-1">
            <p className="font-display text-2xl md:text-4xl text-text leading-none">
              {game.away_team?.name ?? 'TBD'}
            </p>
            <p className="text-xs text-text-muted uppercase tracking-wide">Away</p>
          </div>
        </div>

        <p className="text-sm text-text-muted">{formatGameDateTime(game.scheduled_at)}</p>
      </div>

      {/* ── Quarter Scores ── */}
      {hasScore && (
        <div className="bg-surface border border-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-2.5 text-xs text-text-muted font-medium">Team</th>
                {quarters.map((q) => (
                  <th key={q} className="text-center px-3 py-2.5 text-xs text-text-muted font-medium w-12">
                    Q{q}
                  </th>
                ))}
                {(game.home_ot != null || game.away_ot != null) && (
                  <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium w-12">OT</th>
                )}
                <th className="text-center px-4 py-2.5 text-xs text-text-muted font-medium">Total</th>
              </tr>
            </thead>
            <tbody>
              {[
                {
                  name: game.home_team?.name ?? 'Home',
                  qs: [game.home_q1, game.home_q2, game.home_q3, game.home_q4],
                  ot: game.home_ot,
                  total: game.home_score,
                },
                {
                  name: game.away_team?.name ?? 'Away',
                  qs: [game.away_q1, game.away_q2, game.away_q3, game.away_q4],
                  ot: game.away_ot,
                  total: game.away_score,
                },
              ].map((row) => (
                <tr key={row.name} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-semibold text-text text-sm">{row.name}</td>
                  {quarters.map((_, i) => (
                    <td key={i} className="px-3 py-3 text-center font-mono text-sm text-text-secondary">
                      {row.qs[i] ?? 0}
                    </td>
                  ))}
                  {(game.home_ot != null || game.away_ot != null) && (
                    <td className="px-3 py-3 text-center font-mono text-sm text-text-secondary">
                      {row.ot ?? 0}
                    </td>
                  )}
                  <td className="px-4 py-3 text-center font-display text-2xl text-accent leading-none">
                    {row.total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Game Recap ── */}
      {recap && recap.headline && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <p className="section-eyebrow">Game Recap</p>
            <span className="text-xs text-text-muted font-sans">· AI-generated</span>
          </div>

          <div className="bg-surface border border-border rounded-2xl p-6 md:p-8 space-y-4">
            <h2 className="font-display text-3xl md:text-4xl text-text leading-tight">
              {recap.headline}
            </h2>
            {recap.subhead && (
              <p className="text-text-secondary text-base font-semibold leading-snug border-l-2 border-accent pl-4">
                {recap.subhead}
              </p>
            )}
            {recap.body && (
              <p className="text-text-secondary text-sm leading-relaxed">
                {recap.body}
              </p>
            )}
            <p className="text-xs text-text-muted pt-2">
              Generated by Tipoff AI
            </p>
          </div>
        </section>
      )}

      {/* ── Box Score ── */}
      {isFinal && (
        <section className="space-y-6">
          <h2 className="font-display text-2xl text-text">BOX SCORE</h2>

          {!hasBoxScore ? (
            <p className="text-text-muted text-sm">Box score data not available for this game.</p>
          ) : (
            <div className="space-y-6">
              {[
                { team: game.home_team, rows: homeStats },
                { team: game.away_team, rows: awayStats },
              ].map(({ team, rows }) => (
                rows.length === 0 ? null : (
                  <div key={team?.id} className="space-y-2">
                    <p className="section-eyebrow">{team?.name}</p>
                    <div className="bg-surface border border-border rounded-xl overflow-x-auto">
                      <table className="w-full text-sm min-w-[600px]">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left px-4 py-2.5 text-xs text-text-muted font-medium">Player</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium">PTS</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium">REB</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium">AST</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium">STL</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium">BLK</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden md:table-cell">FG</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden md:table-cell">3PT</th>
                            <th className="text-center px-3 py-2.5 text-xs text-text-muted font-medium hidden md:table-cell">FT</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row) => (
                            <tr key={row.player_id} className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors">
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-2">
                                  {row.jersey_number != null && (
                                    <span className="font-mono text-xs text-text-muted w-5 text-right flex-shrink-0">
                                      #{row.jersey_number}
                                    </span>
                                  )}
                                  <span className="font-semibold text-text text-sm">{row.player_name}</span>
                                </div>
                              </td>
                              <td className="px-3 py-3 text-center font-display text-xl text-accent leading-none">{Number(row.points)}</td>
                              <td className="px-3 py-3 text-center text-sm text-text">{Number(row.rebounds_total)}</td>
                              <td className="px-3 py-3 text-center text-sm text-text">{Number(row.assists)}</td>
                              <td className="px-3 py-3 text-center text-sm text-text">{Number(row.steals)}</td>
                              <td className="px-3 py-3 text-center text-sm text-text">{Number(row.blocks)}</td>
                              <td className="px-3 py-3 text-center text-xs text-text-secondary font-mono hidden md:table-cell">
                                {Number(row.fg_made)}/{Number(row.fg_attempted)}
                                <span className="text-text-muted ml-1">({pct(Number(row.fg_made), Number(row.fg_attempted))})</span>
                              </td>
                              <td className="px-3 py-3 text-center text-xs text-text-secondary font-mono hidden md:table-cell">
                                {Number(row.three_made)}/{Number(row.three_attempted)}
                              </td>
                              <td className="px-3 py-3 text-center text-xs text-text-secondary font-mono hidden md:table-cell">
                                {Number(row.ft_made)}/{Number(row.ft_attempted)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )
              ))}
            </div>
          )}
        </section>
      )}

    </div>
  )
}
