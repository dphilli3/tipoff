/**
 * /scorekeeper/[token]
 * Server component: validates the token, loads game + rosters, hands off to client UI.
 * No auth required — the token IS the credential.
 */
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/server'
import { ScorekeeperUI } from './scorekeeper-ui'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

interface Props {
  params: Promise<{ token: string }>
}

interface GameRow {
  id: string
  status: string
  home_score: number
  away_score: number
  current_quarter: number
  scheduled_at: string
  court: string | null
  scorekeeper_link_token: string
  home_team_id: string | null
  away_team_id: string | null
  home_q1: number; home_q2: number; home_q3: number; home_q4: number
  away_q1: number; away_q2: number; away_q3: number; away_q4: number
}

interface PlayerRow {
  player_id: string
  players: { display_name: string; jersey_number: string | null } | null
}

interface TeamRow {
  id: string
  name: string
  short_name: string | null
}

export default async function ScorekeeperPage({ params }: Props) {
  const { token } = await params
  const admin = createAdminClient()
  const q = admin as Q

  // Load game by token
  const { data: game } = (await q
    .from('games')
    .select(`
      id, status, home_score, away_score, current_quarter,
      scheduled_at, court, scorekeeper_link_token,
      home_team_id, away_team_id,
      home_q1, home_q2, home_q3, home_q4,
      away_q1, away_q2, away_q3, away_q4
    `)
    .eq('scorekeeper_link_token', token)
    .single()) as { data: GameRow | null }

  if (!game) notFound()

  // Enforce time window: available 30 min before tip through end of game
  // Always accessible once in_progress or final (don't lock out mid-game)
  if (game.status === 'scheduled') {
    const tip = new Date(game.scheduled_at).getTime()
    const now = Date.now()
    const WINDOW_BEFORE = 30 * 60 * 1000  // 30 min
    const WINDOW_AFTER  = 60 * 60 * 1000  // 1 hour
    const opensAt = new Date(tip - WINDOW_BEFORE)

    if (now < tip - WINDOW_BEFORE) {
      // Too early — show a holding page
      return (
        <div className="min-h-dvh bg-bg flex flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="font-display text-5xl text-text-muted">NOT YET</p>
          <p className="text-text-muted text-sm max-w-xs">
            This scorekeeper link opens at{' '}
            <span className="text-text font-semibold">
              {opensAt.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </span>
            {' '}— 30 minutes before tip-off.
          </p>
        </div>
      )
    }

    if (now > tip + WINDOW_AFTER) {
      // Expired — game never started and window passed
      return (
        <div className="min-h-dvh bg-bg flex flex-col items-center justify-center gap-4 p-6 text-center">
          <p className="font-display text-5xl text-text-muted">EXPIRED</p>
          <p className="text-text-muted text-sm max-w-xs">
            This scorekeeper link has expired. Ask the director for a new one.
          </p>
        </div>
      )
    }
  }

  // Load teams
  const teamIds = [game.home_team_id, game.away_team_id].filter(Boolean) as string[]
  const { data: teamsData } = teamIds.length
    ? ((await q
        .from('teams')
        .select('id, name, short_name')
        .in('id', teamIds)) as { data: TeamRow[] | null })
    : { data: [] }

  const teamsArr = teamsData ?? []
  const homeTeamRow = teamsArr.find((t) => t.id === game.home_team_id) ?? null
  const awayTeamRow = teamsArr.find((t) => t.id === game.away_team_id) ?? null

  // Load rosters for each team
  async function loadRoster(teamId: string | null) {
    if (!teamId) return []
    const { data } = (await q
      .from('team_members')
      .select('player_id, players(display_name, jersey_number)')
      .eq('team_id', teamId)
      .is('left_at', null)
      .order('players(display_name)')) as { data: PlayerRow[] | null }

    return (data ?? []).map((m) => ({
      id: m.player_id,
      display_name: m.players?.display_name ?? 'Unknown',
      jersey_number: m.players?.jersey_number ?? null,
    }))
  }

  const [homePlayers, awayPlayers] = await Promise.all([
    loadRoster(game.home_team_id),
    loadRoster(game.away_team_id),
  ])

  const homeTeam = {
    id: game.home_team_id ?? 'home',
    name: homeTeamRow?.name ?? 'Home',
    short_name: homeTeamRow?.short_name ?? null,
    players: homePlayers,
  }

  const awayTeam = {
    id: game.away_team_id ?? 'away',
    name: awayTeamRow?.name ?? 'Away',
    short_name: awayTeamRow?.short_name ?? null,
    players: awayPlayers,
  }

  return (
    <ScorekeeperUI
      game={{
        id: game.id,
        status: game.status,
        home_score: game.home_score,
        away_score: game.away_score,
        current_quarter: game.current_quarter,
        home_q1: game.home_q1, home_q2: game.home_q2,
        home_q3: game.home_q3, home_q4: game.home_q4,
        away_q1: game.away_q1, away_q2: game.away_q2,
        away_q3: game.away_q3, away_q4: game.away_q4,
      }}
      homeTeam={homeTeam}
      awayTeam={awayTeam}
      token={token}
    />
  )
}
