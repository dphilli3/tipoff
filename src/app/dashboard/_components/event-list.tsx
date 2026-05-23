/**
 * Shared server component for /dashboard/leagues and /dashboard/tournaments.
 * Filters by leagueType so each page shows only what belongs to it.
 */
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

interface Props {
  leagueType: 'season' | 'tournament'
}

export async function EventList({ leagueType }: Props) {
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: { user } } = await supabase.auth.getUser()

  const { data: org } = (await q
    .from('organizations')
    .select('id, name')
    .eq('owner_user_id', user!.id)
    .single()) as { data: { id: string; name: string } | null }

  const items: LeagueSummary[] = org
    ? ((await q
        .from('leagues')
        .select('id, name, slug, league_type, season_start, season_end, is_public, registration_open')
        .eq('organization_id', org.id)
        .eq('league_type', leagueType)
        .order('created_at', { ascending: false })) as { data: LeagueSummary[] | null }).data ?? []
    : []

  // Team counts
  const ids = items.map((l) => l.id)
  const { data: divisionData } = ids.length
    ? ((await q
        .from('divisions')
        .select('id, league_id')
        .in('league_id', ids)) as { data: { id: string; league_id: string }[] | null })
    : { data: [] }

  const divisions = divisionData ?? []
  const divIds = divisions.map((d) => d.id)

  const { data: teamData } = divIds.length
    ? ((await q
        .from('teams')
        .select('division_id')
        .in('division_id', divIds)) as { data: { division_id: string }[] | null })
    : { data: [] }

  const divToLeague = new Map(divisions.map((d) => [d.id, d.league_id]))
  const teamCountByLeague = new Map<string, number>()
  for (const team of teamData ?? []) {
    const lid = divToLeague.get(team.division_id)
    if (lid) teamCountByLeague.set(lid, (teamCountByLeague.get(lid) ?? 0) + 1)
  }

  function formatDates(start: string | null, end: string | null) {
    if (!start) return null
    const fmt = (d: string) =>
      new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    return end ? `${fmt(start)} – ${fmt(end)}` : fmt(start)
  }

  const isTournament = leagueType === 'tournament'
  const noun = isTournament ? 'tournament' : 'league'

  if (items.length === 0) {
    return (
      <div className="card p-12 text-center space-y-3">
        <div className="text-5xl">{isTournament ? '🏅' : '🏆'}</div>
        <p className="font-semibold text-text">No {noun}s yet</p>
        <p className="text-text-muted text-sm max-w-xs mx-auto">
          {isTournament
            ? 'Set up a bracket tournament — single elim, double elim, or pool play.'
            : 'Create a season league with a round-robin schedule and standings.'}
        </p>
        <Link href="/create" className="btn btn-primary btn-sm inline-flex">
          <Plus className="w-4 h-4" />
          Create {noun}
        </Link>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <Link
          key={item.id}
          href={`/dashboard/leagues/${item.id}`}
          className="card card-hover flex items-center gap-4 px-5 py-4"
        >
          <div className="flex-1 min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-text">{item.name}</span>
              {item.registration_open && <Badge variant="gold">Reg. Open</Badge>}
              {!item.is_public && <Badge variant="warning">Private</Badge>}
            </div>
            <div className="flex items-center gap-3 text-xs text-text-muted">
              {formatDates(item.season_start, item.season_end) && (
                <span>{formatDates(item.season_start, item.season_end)}</span>
              )}
              <span>{teamCountByLeague.get(item.id) ?? 0} teams</span>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-text-muted flex-shrink-0" />
        </Link>
      ))}
    </div>
  )
}
