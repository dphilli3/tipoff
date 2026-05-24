import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { StatsTable } from './stats-table'
import type { StatRow } from './stats-table'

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

    const leagueIds = (leagueData ?? []).map((l: { id: string }) => l.id)

    if (leagueIds.length) {
      const { data: divData } = (await q
        .from('divisions')
        .select('id')
        .in('league_id', leagueIds)) as { data: { id: string }[] | null }

      const divisionIds = (divData ?? []).map((d: { id: string }) => d.id)

      if (divisionIds.length) {
        const { data: teamData } = (await q
          .from('teams')
          .select('id')
          .in('division_id', divisionIds)) as { data: { id: string }[] | null }

        const teamIds = (teamData ?? []).map((t: { id: string }) => t.id)

        if (teamIds.length) {
          const { data: memberData } = (await q
            .from('team_members')
            .select('player_id')
            .in('team_id', teamIds)) as { data: { player_id: string }[] | null }

          playerIds = [...new Set((memberData ?? []).map((m: { player_id: string }) => m.player_id))]
        }
      }
    }
  }

  // Fetch all players with stats (no limit — client sorts by PPG)
  const { data: topScorers } = playerIds.length
    ? ((await q
        .from('player_career_stats')
        .select('player_id, display_name, games_played, total_points, total_rebounds, total_assists, total_steals')
        .in('player_id', playerIds)
        .gt('games_played', 0)) as { data: StatRow[] | null })
    : { data: [] as StatRow[] }

  const players = topScorers ?? []

  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="font-display text-4xl text-text">STATS</h1>

      {players.length === 0 ? (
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
          <StatsTable rows={players} />
        </div>
      )}
    </div>
  )
}
