import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Plus, ArrowRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { LeagueType } from '@/types/database'

interface LeagueSummary {
  id: string
  name: string
  slug: string
  league_type: LeagueType
  season_start: string | null
  season_end: string | null
  is_public: boolean
  registration_open: boolean
}

export default async function LeaguesPage() {
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: { user } } = await supabase.auth.getUser()

  const { data: org } = (await q
    .from('organizations')
    .select('id, name')
    .eq('owner_user_id', user!.id)
    .single()) as { data: { id: string; name: string } | null }

  const leagues: LeagueSummary[] = org
    ? ((await q
        .from('leagues')
        .select('id, name, slug, league_type, season_start, season_end, is_public, registration_open')
        .eq('organization_id', org.id)
        .order('created_at', { ascending: false })) as { data: LeagueSummary[] | null }).data ?? []
    : []

  // Get division IDs to count teams
  const leagueIds = leagues.map((l) => l.id)
  const { data: divisionData } = leagueIds.length
    ? ((await q
        .from('divisions')
        .select('id, league_id')
        .in('league_id', leagueIds)) as { data: { id: string; league_id: string }[] | null })
    : { data: [] }

  const divisions = divisionData ?? []
  const divisionIds = divisions.map((d) => d.id)

  // Team counts per league
  const { data: teamData } = divisionIds.length
    ? ((await q
        .from('teams')
        .select('division_id')
        .in('division_id', divisionIds)) as { data: { division_id: string }[] | null })
    : { data: [] }

  const teams = teamData ?? []

  // Map division → league
  const divToLeague = new Map(divisions.map((d) => [d.id, d.league_id]))
  const teamCountByLeague = new Map<string, number>()
  for (const team of teams) {
    const leagueId = divToLeague.get(team.division_id)
    if (leagueId) teamCountByLeague.set(leagueId, (teamCountByLeague.get(leagueId) ?? 0) + 1)
  }

  function formatDates(start: string | null, end: string | null) {
    if (!start) return null
    const fmt = (d: string) =>
      new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    return end ? `${fmt(start)} – ${fmt(end)}` : fmt(start)
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-text">YOUR LEAGUES</h1>
        <Link href="/create" className="btn btn-primary btn-sm">
          <Plus className="w-4 h-4" />
          New
        </Link>
      </div>

      {leagues.length === 0 ? (
        <div className="card p-12 text-center space-y-3">
          <div className="text-5xl">🏆</div>
          <p className="font-semibold text-text">No leagues yet</p>
          <p className="text-text-muted text-sm">Create your first league or tournament to get started.</p>
          <Link href="/create" className="btn btn-primary btn-sm inline-flex">
            <Plus className="w-4 h-4" />
            Create league
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {leagues.map((league) => (
            <Link
              key={league.id}
              href={`/dashboard/leagues/${league.id}`}
              className="card card-hover flex items-center gap-4 px-5 py-4"
            >
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-text">{league.name}</span>
                  <Badge variant={league.league_type === 'tournament' ? 'accent' : 'muted'}>
                    {league.league_type === 'tournament' ? 'Tournament' : 'Season'}
                  </Badge>
                  {league.registration_open && <Badge variant="gold">Reg. Open</Badge>}
                  {!league.is_public && <Badge variant="warning">Private</Badge>}
                </div>
                <div className="flex items-center gap-3 text-xs text-text-muted">
                  {formatDates(league.season_start, league.season_end) && (
                    <span>{formatDates(league.season_start, league.season_end)}</span>
                  )}
                  <span>{teamCountByLeague.get(league.id) ?? 0} teams</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-text-muted flex-shrink-0" />
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
