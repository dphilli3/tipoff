import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Upload, Plus } from 'lucide-react'

interface TeamRow {
  id: string
  name: string
  short_name: string | null
  wins: number
  losses: number
  division_id: string
}

interface DivisionRow {
  id: string
  league_id: string
}

interface LeagueRow {
  id: string
  name: string
  slug: string
}

export default async function TeamsPage() {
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
        <h1 className="font-display text-4xl text-text">TEAMS</h1>
        <p className="text-text-muted">Create a league first to add teams.</p>
        <Link href="/create" className="btn btn-primary btn-sm inline-flex">
          <Plus className="w-4 h-4" /> Create league
        </Link>
      </div>
    )
  }

  const { data: leaguesData } = (await q
    .from('leagues')
    .select('id, name, slug')
    .eq('organization_id', org.id)
    .order('created_at', { ascending: false })) as { data: LeagueRow[] | null }

  const leagues = leaguesData ?? []
  const leagueIds = leagues.map((l) => l.id)
  const leagueMap = new Map(leagues.map((l) => [l.id, l.name]))
  const leagueSlugMap = new Map(leagues.map((l) => [l.id, l.slug]))

  const { data: divisionsData } = leagueIds.length
    ? ((await q
        .from('divisions')
        .select('id, league_id')
        .in('league_id', leagueIds)) as { data: DivisionRow[] | null })
    : { data: [] }

  const divisions = divisionsData ?? []
  const divisionIds = divisions.map((d) => d.id)
  const divToLeague = new Map(divisions.map((d) => [d.id, d.league_id]))

  const { data: teamsData } = divisionIds.length
    ? ((await q
        .from('teams')
        .select('id, name, short_name, wins, losses, division_id')
        .in('division_id', divisionIds)
        .order('name')) as { data: TeamRow[] | null })
    : { data: [] }

  const teams = teamsData ?? []

  // Count players per team
  const teamIds = teams.map((t) => t.id)
  const { data: memberData } = teamIds.length
    ? ((await q
        .from('team_members')
        .select('team_id')
        .in('team_id', teamIds)
        .is('left_at', null)) as { data: { team_id: string }[] | null })
    : { data: [] }

  const playerCountByTeam = new Map<string, number>()
  for (const m of memberData ?? []) {
    playerCountByTeam.set(m.team_id, (playerCountByTeam.get(m.team_id) ?? 0) + 1)
  }

  // Group teams by league
  const teamsByLeague = new Map<string, TeamRow[]>()
  for (const team of teams) {
    const leagueId = divToLeague.get(team.division_id)
    if (!leagueId) continue
    if (!teamsByLeague.has(leagueId)) teamsByLeague.set(leagueId, [])
    teamsByLeague.get(leagueId)!.push(team)
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-text">
          TEAMS{teams.length > 0 && ` (${teams.length})`}
        </h1>
      </div>

      {teams.length === 0 && (
        <div className="card p-12 text-center space-y-3">
          <div className="text-5xl">👥</div>
          <p className="font-semibold text-text">No teams yet</p>
          <p className="text-text-muted text-sm max-w-xs mx-auto">
            Go to a league to add teams individually or import a CSV roster.
          </p>
          <Link href="/dashboard/leagues" className="btn btn-primary btn-sm inline-flex">
            View leagues
          </Link>
        </div>
      )}

      {Array.from(teamsByLeague.entries()).map(([leagueId, leagueTeams]) => (
        <div key={leagueId} className="space-y-3">
          <div className="flex items-center justify-between">
            <Link
              href={`/dashboard/leagues/${leagueId}`}
              className="font-display text-xl text-text hover:text-accent transition-colors"
            >
              {leagueMap.get(leagueId) ?? 'League'}
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href={`/dashboard/leagues/${leagueId}/teams/import`}
                className="btn btn-secondary btn-sm"
              >
                <Upload className="w-4 h-4" />
                Import CSV
              </Link>
              <Link
                href={`/dashboard/leagues/${leagueId}/teams/new`}
                className="btn btn-secondary btn-sm"
              >
                <Plus className="w-4 h-4" />
                Add team
              </Link>
            </div>
          </div>

          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2">
                  <th className="text-left px-5 py-3 text-xs text-text-muted font-medium">Team</th>
                  <th className="text-center px-4 py-3 text-xs text-text-muted font-medium">Players</th>
                  <th className="text-center px-4 py-3 text-xs text-text-muted font-medium">W</th>
                  <th className="text-center px-4 py-3 text-xs text-text-muted font-medium">L</th>
                </tr>
              </thead>
              <tbody>
                {leagueTeams.map((team) => (
                  <tr
                    key={team.id}
                    className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors"
                  >
                    <td className="px-5 py-3">
                      {leagueSlugMap.get(leagueId) && org ? (
                        <Link
                          href={`/${org.slug}/${leagueSlugMap.get(leagueId)}/teams/${team.id}`}
                          className="font-medium text-text hover:text-accent transition-colors"
                        >
                          {team.name}
                        </Link>
                      ) : (
                        <span className="font-medium text-text">{team.name}</span>
                      )}
                      {team.short_name && (
                        <span className="ml-2 text-xs text-text-muted font-mono">{team.short_name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center text-text-muted">
                      {playerCountByTeam.get(team.id) ?? 0}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-text">{team.wins}</td>
                    <td className="px-4 py-3 text-center font-mono text-text">{team.losses}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  )
}
