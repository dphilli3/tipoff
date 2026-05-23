import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

interface StatRow {
  player_id: string
  display_name: string
  games_played: number
  total_points: number
  total_rebounds: number
  total_assists: number
  total_steals: number
}

export default async function StatsPage() {
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: { user } } = await supabase.auth.getUser()

  const { data: org } = (await q
    .from('organizations')
    .select('id')
    .eq('owner_user_id', user!.id)
    .single()) as { data: { id: string } | null }

  // Scope to players who have played in this org's leagues:
  // org → leagues → divisions → teams → team_members → player_ids
  let playerIds: string[] = []

  if (org) {
    const { data: leagueData } = (await q
      .from('leagues')
      .select('id')
      .eq('organization_id', org.id)) as { data: { id: string }[] | null }

    const leagueIds = (leagueData ?? []).map((l) => l.id)

    if (leagueIds.length) {
      const { data: divData } = (await q
        .from('divisions')
        .select('id')
        .in('league_id', leagueIds)) as { data: { id: string }[] | null }

      const divisionIds = (divData ?? []).map((d) => d.id)

      if (divisionIds.length) {
        const { data: teamData } = (await q
          .from('teams')
          .select('id')
          .in('division_id', divisionIds)) as { data: { id: string }[] | null }

        const teamIds = (teamData ?? []).map((t) => t.id)

        if (teamIds.length) {
          const { data: memberData } = (await q
            .from('team_members')
            .select('player_id')
            .in('team_id', teamIds)) as { data: { player_id: string }[] | null }

          playerIds = [...new Set((memberData ?? []).map((m) => m.player_id))]
        }
      }
    }
  }

  const { data: topScorers } = playerIds.length
    ? ((await q
        .from('player_career_stats')
        .select('player_id, display_name, games_played, total_points, total_rebounds, total_assists, total_steals')
        .in('player_id', playerIds)
        .gt('games_played', 0)
        .order('total_points', { ascending: false })
        .limit(20)) as { data: StatRow[] | null })
    : { data: [] }

  const leaders = topScorers ?? []

  function ppg(row: StatRow) {
    return row.games_played > 0 ? (row.total_points / row.games_played).toFixed(1) : '—'
  }
  function rpg(row: StatRow) {
    return row.games_played > 0 ? (row.total_rebounds / row.games_played).toFixed(1) : '—'
  }
  function apg(row: StatRow) {
    return row.games_played > 0 ? (row.total_assists / row.games_played).toFixed(1) : '—'
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="font-display text-4xl text-text">STATS</h1>

      {leaders.length === 0 ? (
        <div className="card p-12 text-center space-y-3">
          <div className="text-5xl">📊</div>
          <p className="font-semibold text-text">No stats yet</p>
          <p className="text-text-muted text-sm max-w-xs mx-auto">
            Stats appear here once games have been scored. Use the scorekeeper to enter game events.
          </p>
          <Link href="/dashboard/leagues" className="btn btn-secondary btn-sm inline-flex">
            View leagues
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="font-display text-xl text-text">SCORING LEADERS</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2">
                  <th className="text-left px-5 py-3 text-xs text-text-muted font-medium w-8">#</th>
                  <th className="text-left px-4 py-3 text-xs text-text-muted font-medium">Player</th>
                  <th className="text-center px-4 py-3 text-xs text-text-muted font-medium">GP</th>
                  <th className="text-center px-4 py-3 text-xs text-text-muted font-medium">PPG</th>
                  <th className="text-center px-4 py-3 text-xs text-text-muted font-medium">RPG</th>
                  <th className="text-center px-4 py-3 text-xs text-text-muted font-medium">APG</th>
                </tr>
              </thead>
              <tbody>
                {leaders.map((row, i) => (
                  <tr
                    key={row.player_id}
                    className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors"
                  >
                    <td className="px-5 py-3 text-text-muted font-mono text-xs">{i + 1}</td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/players/${row.player_id}`}
                        className="font-medium text-text hover:text-accent transition-colors"
                      >
                        {row.display_name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-center text-text-muted">{row.games_played}</td>
                    <td className="px-4 py-3 text-center font-display text-lg text-accent">{ppg(row)}</td>
                    <td className="px-4 py-3 text-center font-mono text-text">{rpg(row)}</td>
                    <td className="px-4 py-3 text-center font-mono text-text">{apg(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-text-muted">
            Showing global career stats. Per-league leaderboards coming soon.
          </p>
        </div>
      )}
    </div>
  )
}
