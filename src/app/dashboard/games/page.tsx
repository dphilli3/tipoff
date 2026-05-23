import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import { GameStatusBadge } from '@/components/ui/badge'
import { formatGameDateTime } from '@/lib/utils/format'
import type { GameStatus } from '@/types/database'

interface GameRow {
  id: string
  scheduled_at: string
  status: GameStatus
  home_score: number
  away_score: number
  court: string | null
  league_id: string
  home_team: { id: string; name: string } | null
  away_team: { id: string; name: string } | null
}

interface LeagueMap {
  [id: string]: { name: string; slug: string; org_slug: string }
}

export default async function AllGamesPage() {
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: { user } } = await supabase.auth.getUser()

  const { data: org } = (await q
    .from('organizations')
    .select('id, slug')
    .eq('owner_user_id', user!.id)
    .single()) as { data: { id: string; slug: string } | null }

  if (!org) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-4xl text-text">SCHEDULE</h1>
        <p className="text-text-muted">Create a league first to schedule games.</p>
        <Link href="/create" className="btn btn-primary btn-sm inline-flex">
          <Plus className="w-4 h-4" /> Create league
        </Link>
      </div>
    )
  }

  // Fetch leagues for this org
  const { data: leaguesData } = (await q
    .from('leagues')
    .select('id, name, slug')
    .eq('organization_id', org.id)) as { data: { id: string; name: string; slug: string }[] | null }

  const leagues = leaguesData ?? []
  const leagueIds = leagues.map((l) => l.id)

  const leagueMap: LeagueMap = {}
  for (const l of leagues) {
    leagueMap[l.id] = { name: l.name, slug: l.slug, org_slug: org.slug }
  }

  if (leagueIds.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="font-display text-4xl text-text">SCHEDULE</h1>
        <p className="text-text-muted">No leagues yet.</p>
        <Link href="/create" className="btn btn-primary btn-sm inline-flex">
          <Plus className="w-4 h-4" /> Create league
        </Link>
      </div>
    )
  }

  // Fetch all games
  const { data: gamesData } = (await q
    .from('games')
    .select(`
      id, scheduled_at, status, home_score, away_score, court, league_id,
      home_team:teams!games_home_team_id_fkey(id, name),
      away_team:teams!games_away_team_id_fkey(id, name)
    `)
    .in('league_id', leagueIds)
    .order('scheduled_at', { ascending: true })) as { data: GameRow[] | null }

  const games = gamesData ?? []

  // Group by league
  const byLeague = new Map<string, GameRow[]>()
  for (const game of games) {
    if (!byLeague.has(game.league_id)) byLeague.set(game.league_id, [])
    byLeague.get(game.league_id)!.push(game)
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-text">SCHEDULE</h1>
      </div>

      {games.length === 0 && (
        <div className="card p-12 text-center space-y-3">
          <div className="text-5xl">📅</div>
          <p className="font-semibold text-text">No games scheduled</p>
          <p className="text-text-muted text-sm">Go to a league to schedule games.</p>
          <Link href="/dashboard/leagues" className="btn btn-primary btn-sm inline-flex">
            View leagues
          </Link>
        </div>
      )}

      {Array.from(byLeague.entries()).map(([leagueId, leagueGames]) => {
        const league = leagueMap[leagueId]
        return (
          <div key={leagueId} className="space-y-3">
            <div className="flex items-center justify-between">
              <Link
                href={`/dashboard/leagues/${leagueId}`}
                className="font-display text-xl text-text hover:text-accent transition-colors"
              >
                {league?.name ?? 'League'}
              </Link>
              <Link
                href={`/dashboard/leagues/${leagueId}/games/new`}
                className="btn btn-secondary btn-sm"
              >
                <Plus className="w-4 h-4" />
                Add game
              </Link>
            </div>

            <div className="space-y-1.5">
              {leagueGames.map((game) => {
                const isLive = game.status === 'in_progress'
                const isFinal = game.status === 'final'
                return (
                  <div
                    key={game.id}
                    className="bg-surface border border-border rounded-xl px-4 py-3 flex items-center gap-4 flex-wrap"
                  >
                    <div className="w-36 flex-shrink-0">
                      <p className="text-xs text-text-muted">{formatGameDateTime(game.scheduled_at)}</p>
                      {game.court && (
                        <p className="text-xs text-text-muted mt-0.5 truncate">{game.court}</p>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-text">
                        {game.home_team?.name ?? 'TBD'}
                        <span className="text-text-muted font-normal mx-2">vs</span>
                        {game.away_team?.name ?? 'TBD'}
                      </p>
                    </div>
                    {(isLive || isFinal) && (
                      <span className="font-display text-xl text-accent flex-shrink-0">
                        {game.home_score} – {game.away_score}
                      </span>
                    )}
                    <GameStatusBadge status={game.status} />
                  </div>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}
