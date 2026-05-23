import { notFound } from 'next/navigation'
import Link from 'next/link'
import { Plus, Upload, ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'

interface Props {
  params: Promise<{ id: string }>
}

interface TeamRow {
  id: string
  name: string
  short_name: string | null
  wins: number
  losses: number
}


export default async function TeamsPage({ params }: Props) {
  const { id: leagueId } = await params
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: league } = (await q
    .from('leagues')
    .select('name, slug, organizations(slug)')
    .eq('id', leagueId)
    .single()) as { data: { name: string; slug: string; organizations: { slug: string } } | null }

  if (!league) notFound()

  const orgSlug = (league.organizations as { slug: string }).slug
  const leagueSlug = league.slug

  const { data: divisions } = (await q
    .from('divisions')
    .select('id')
    .eq('league_id', leagueId)) as { data: { id: string }[] | null }

  const divisionIds = (divisions ?? []).map((d) => d.id)

  const { data: teamsData } = divisionIds.length
    ? ((await q
        .from('teams')
        .select('id, name, short_name, wins, losses')
        .in('division_id', divisionIds)
        .order('name')) as { data: TeamRow[] | null })
    : { data: [] }

  const teams = teamsData ?? []
  const teamIds = teams.map((t) => t.id)

  // Count players per team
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
            <h1 className="font-display text-3xl text-text leading-none">
              TEAMS{teams.length > 0 && ` (${teams.length})`}
            </h1>
          </div>
        </div>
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
            className="btn btn-primary btn-sm"
          >
            <Plus className="w-4 h-4" />
            Add team
          </Link>
        </div>
      </div>

      {/* Empty */}
      {teams.length === 0 && (
        <div className="card p-12 text-center space-y-3">
          <div className="text-5xl">👥</div>
          <p className="font-semibold text-text">No teams yet</p>
          <p className="text-text-muted text-sm max-w-xs mx-auto">
            Import all your teams at once with a CSV, or add them one at a time.
          </p>
          <div className="flex items-center justify-center gap-2">
            <Link
              href={`/dashboard/leagues/${leagueId}/teams/import`}
              className="btn btn-primary btn-sm"
            >
              <Upload className="w-4 h-4" />
              Import CSV
            </Link>
            <Link
              href={`/dashboard/leagues/${leagueId}/teams/new`}
              className="btn btn-secondary btn-sm"
            >
              Add manually
            </Link>
          </div>
        </div>
      )}

      {/* Table */}
      {teams.length > 0 && (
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
              {teams.map((team) => (
                <tr
                  key={team.id}
                  className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors"
                >
                  <td className="px-5 py-3">
                    <div>
                      <Link
                        href={`/${orgSlug}/${leagueSlug}/teams/${team.id}`}
                        className="font-medium text-text hover:text-accent transition-colors"
                      >
                        {team.name}
                      </Link>
                      {team.short_name && (
                        <span className="ml-2 text-xs text-text-muted font-mono">
                          {team.short_name}
                        </span>
                      )}
                    </div>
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
      )}
    </div>
  )
}
