import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Plus, ArrowLeft, ClipboardList } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { GameStatusBadge } from '@/components/ui/badge'
import type { GameStatus } from '@/types/database'

interface Props {
  params: Promise<{ id: string }>
}

interface GameRow {
  id: string
  scheduled_at: string
  status: GameStatus
  home_score: number
  away_score: number
  court: string | null
  home_team: { id: string; name: string } | null
  away_team: { id: string; name: string } | null
}

export default async function SchedulePage({ params }: Props) {
  const { id: leagueId } = await params
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  /* ── Fetch league name ────────────────────────────────────────────────── */
  const { data: league } = (await q
    .from('leagues')
    .select('name, league_type, slug, organizations(slug)')
    .eq('id', leagueId)
    .single()) as { data: { name: string; league_type: string; slug: string; organizations: { slug: string } } | null }

  if (!league) notFound()

  /* ── Fetch games ──────────────────────────────────────────────────────── */
  const { data: gamesData } = (await q
    .from('games')
    .select(`
      id, scheduled_at, status, home_score, away_score, court,
      home_team:teams!games_home_team_id_fkey(id, name),
      away_team:teams!games_away_team_id_fkey(id, name)
    `)
    .eq('league_id', leagueId)
    .order('scheduled_at', { ascending: true })) as { data: GameRow[] | null }

  const games = gamesData ?? []

  /* ── Group by date ────────────────────────────────────────────────────── */
  const byDate = new Map<string, GameRow[]>()
  for (const game of games) {
    const dateKey = game.scheduled_at.slice(0, 10) // YYYY-MM-DD
    if (!byDate.has(dateKey)) byDate.set(dateKey, [])
    byDate.get(dateKey)!.push(game)
  }

  function formatDateHeader(dateStr: string) {
    const d = new Date(dateStr + 'T12:00:00') // noon to avoid timezone shift
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)

    if (d.toDateString() === today.toDateString()) return 'Today'
    if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow'
    return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  }

  function formatTime(scheduledAt: string) {
    return new Date(scheduledAt).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/leagues/${leagueId}`}
            className="text-text-muted hover:text-text transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <p className="section-eyebrow">{league.name}</p>
            <h1 className="font-display text-3xl text-text leading-none">SCHEDULE</h1>
          </div>
        </div>
        <Link
          href={`/dashboard/leagues/${leagueId}/games/new`}
          className="btn btn-primary btn-sm flex-shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add game
        </Link>
      </div>

      {/* Empty state */}
      {games.length === 0 && (
        <div className="card p-12 text-center space-y-3">
          <div className="text-5xl">📅</div>
          <p className="font-semibold text-text">No games scheduled yet</p>
          <p className="text-text-muted text-sm max-w-xs mx-auto">
            Add games one at a time or wait until teams are set to build the bracket.
          </p>
          <Link
            href={`/dashboard/leagues/${leagueId}/games/new`}
            className="btn btn-primary btn-sm inline-flex"
          >
            <Plus className="w-4 h-4" />
            Add first game
          </Link>
        </div>
      )}

      {/* Schedule grouped by date */}
      {Array.from(byDate.entries()).map(([dateKey, dayGames]) => (
        <div key={dateKey} className="space-y-2">
          {/* Date header */}
          <div className="flex items-center gap-3">
            <div className="text-center w-12 flex-shrink-0">
              <p className="font-display text-2xl text-text leading-none">
                {new Date(dateKey + 'T12:00:00').getDate()}
              </p>
              <p className="text-xs text-text-muted uppercase">
                {new Date(dateKey + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' })}
              </p>
            </div>
            <div className="flex-1">
              <p className="font-display text-lg text-text">{formatDateHeader(dateKey)}</p>
              <p className="text-xs text-text-muted">{dayGames.length} game{dayGames.length !== 1 ? 's' : ''}</p>
            </div>
          </div>

          {/* Games */}
          <div className="space-y-1.5 ml-15">
            {dayGames.map((game) => (
              <GameRow
                key={game.id}
                game={game}
                leagueId={leagueId}
                orgSlug={(league.organizations as { slug: string }).slug}
                leagueSlug={league.slug}
                formatTime={formatTime}
              />
            ))}
          </div>
        </div>
      ))}

      {/* Total */}
      {games.length > 0 && (
        <p className="text-xs text-text-muted text-center">
          {games.length} game{games.length !== 1 ? 's' : ''} total
        </p>
      )}
    </div>
  )
}

/* ─── Game row ───────────────────────────────────────────────────────────── */

function GameRow({
  game,
  leagueId,
  orgSlug,
  leagueSlug,
  formatTime,
}: {
  game: GameRow
  leagueId: string
  orgSlug: string
  leagueSlug: string
  formatTime: (s: string) => string
}) {
  const isLive = game.status === 'in_progress'
  const isFinal = game.status === 'final'

  // Row always navigates to the public game page (score, recap, box score).
  // Clipboard icon is the only entry point into scorekeeper setup.
  const publicHref = `/${orgSlug}/${leagueSlug}/games/${game.id}`
  const scorekeeperHref = `/dashboard/leagues/${leagueId}/games/${game.id}/scorekeeper`

  return (
    // Stretched-link pattern: an empty absolute <Link> covers the whole row at z-0.
    // The clipboard <Link> sits at z-10 above it — they are DOM siblings, not nested <a> tags.
    <div className="relative bg-surface border border-border rounded-xl px-4 py-3 flex items-center gap-4 flex-wrap hover:border-accent/30 hover:bg-surface-2/50 transition-all">
      <Link href={publicHref} className="absolute inset-0 rounded-xl z-0" aria-label="View game" />

      {/* Time */}
      <div className="relative z-10 w-16 flex-shrink-0">
        <p className="text-xs text-text-muted font-mono">{formatTime(game.scheduled_at)}</p>
        {game.court && (
          <p className="text-xs text-text-muted mt-0.5 truncate">{game.court}</p>
        )}
      </div>

      {/* Matchup */}
      <div className="relative z-10 flex-1 min-w-0">
        <p className="text-sm font-medium text-text">
          {game.home_team?.name ?? 'TBD'}
          <span className="text-text-muted font-normal mx-2">vs</span>
          {game.away_team?.name ?? 'TBD'}
        </p>
      </div>

      {/* Score (live/final) */}
      {(isLive || isFinal) && (
        <span className="relative z-10 font-display text-xl text-accent flex-shrink-0">
          {game.home_score} – {game.away_score}
        </span>
      )}

      {/* Status badge + clipboard (only clipboard navigates to scorekeeper) */}
      <div className="relative z-10 flex items-center gap-2 flex-shrink-0">
        <GameStatusBadge status={game.status} />
        {(game.status === 'scheduled' || isLive) && (
          <Link
            href={scorekeeperHref}
            className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-surface-2 transition-colors"
            aria-label="Open scorekeeper setup"
          >
            <ClipboardList className="w-4 h-4" />
          </Link>
        )}
      </div>
    </div>
  )
}
