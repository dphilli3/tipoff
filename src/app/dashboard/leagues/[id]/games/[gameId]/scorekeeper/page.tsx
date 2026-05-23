import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { ScorekeeperHandoff } from './scorekeeper-handoff'
import { formatGameDateTime } from '@/lib/utils/format'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

interface Props {
  params: Promise<{ id: string; gameId: string }>
}

interface GameRow {
  id: string
  scheduled_at: string
  court: string | null
  status: string
  scorekeeper_link_token: string
  scorekeeper_link_pin: string | null
  home_team_id: string | null
  away_team_id: string | null
}

interface TeamRow {
  id: string
  name: string
}

export default async function ScorekeeperSetupPage({ params }: Props) {
  const { id: leagueId, gameId } = await params
  const supabase = await createClient()
  const admin = createAdminClient()

  // Auth check
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) notFound()

  // Verify director owns this league
  const { data: league } = (await (supabase as Q)
    .from('leagues')
    .select('organization_id, name')
    .eq('id', leagueId)
    .single()) as { data: { organization_id: string; name: string } | null }

  if (!league) notFound()

  const { data: org } = (await (supabase as Q)
    .from('organizations')
    .select('id')
    .eq('id', league.organization_id)
    .eq('owner_user_id', user.id)
    .single()) as { data: { id: string } | null }

  if (!org) notFound()

  // Fetch game
  const { data: game } = (await (admin as Q)
    .from('games')
    .select('id, scheduled_at, court, status, scorekeeper_link_token, scorekeeper_link_pin, home_team_id, away_team_id')
    .eq('id', gameId)
    .eq('league_id', leagueId)
    .single()) as { data: GameRow | null }

  if (!game) notFound()

  // Fetch team names
  const teamIds = [game.home_team_id, game.away_team_id].filter(Boolean) as string[]
  const { data: teamsData } = teamIds.length
    ? ((await (admin as Q)
        .from('teams')
        .select('id, name')
        .in('id', teamIds)) as { data: TeamRow[] | null })
    : { data: [] }

  const teams = teamsData ?? []
  const homeTeam = teams.find((t) => t.id === game.home_team_id)
  const awayTeam = teams.find((t) => t.id === game.away_team_id)

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  const scorekeeperUrl = `${appUrl}/scorekeeper/${game.scorekeeper_link_token}`

  return (
    <div className="max-w-md space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/leagues/${leagueId}/games`}
          className="text-text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="font-display text-3xl text-text leading-none">SCOREKEEPER</h1>
      </div>

      {/* Game summary */}
      <div className="card p-4 space-y-1">
        <p className="font-semibold text-text">
          {homeTeam?.name ?? 'TBD'} vs {awayTeam?.name ?? 'TBD'}
        </p>
        <p className="text-sm text-text-muted">
          {formatGameDateTime(game.scheduled_at)}
          {game.court && <> · {game.court}</>}
        </p>
        <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full ${
          game.status === 'in_progress'
            ? 'bg-accent/10 text-accent'
            : game.status === 'final'
            ? 'bg-surface-2 text-text-muted'
            : 'bg-surface-2 text-text-muted'
        }`}>
          {game.status === 'in_progress' && <span className="live-dot" />}
          {game.status === 'scheduled' ? 'Scheduled' : game.status === 'in_progress' ? 'Live' : 'Final'}
        </span>
      </div>

      <ScorekeeperHandoff
        gameId={game.id}
        leagueId={leagueId}
        scorekeeperUrl={scorekeeperUrl}
        pin={game.scorekeeper_link_pin}
        status={game.status}
      />
    </div>
  )
}
