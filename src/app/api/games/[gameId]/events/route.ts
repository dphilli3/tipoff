/**
 * POST /api/games/[gameId]/events
 * Insert a game event. Scorekeepers pass their token instead of a session cookie.
 * Uses admin client to bypass RLS — token validation is the auth mechanism.
 *
 * DELETE /api/games/[gameId]/events
 * Undo the last event by id (passed in body). Same token auth.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

const VALID_EVENT_TYPES = new Set([
  'made_2', 'made_3', 'made_ft',
  'missed_2', 'missed_3', 'missed_ft',
  'rebound_off', 'rebound_def',
  'assist', 'steal', 'block',
  'turnover',
  'foul_personal', 'foul_technical', 'foul_flagrant',
  'quarter_start', 'quarter_end',
  'timeout', 'jump_ball',
])

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

interface GameRow {
  id: string
  status: string
  current_quarter: number
  scorekeeper_link_token: string
  league_id: string
}

async function validateToken(gameId: string, token: string): Promise<GameRow | null> {
  const admin = createAdminClient()
  const { data } = (await (admin as Q)
    .from('games')
    .select('id, status, current_quarter, scorekeeper_link_token, league_id')
    .eq('id', gameId)
    .eq('scorekeeper_link_token', token)
    .single()) as { data: GameRow | null }
  return data
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params
  const admin = createAdminClient()
  const q = admin as Q

  let body: {
    token?: string
    event_type?: string
    player_id?: string | null
    team_id?: string | null
    quarter?: number
    clock_seconds?: number | null
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  if (!body.token) return NextResponse.json({ error: 'Token required.' }, { status: 401 })
  if (!body.event_type || !VALID_EVENT_TYPES.has(body.event_type))
    return NextResponse.json({ error: 'Invalid event_type.' }, { status: 400 })

  const game = await validateToken(gameId, body.token)
  if (!game) return NextResponse.json({ error: 'Invalid token or game not found.' }, { status: 403 })

  const { data: event, error } = (await q
    .from('game_events')
    .insert({
      game_id: gameId,
      event_type: body.event_type,
      player_id: body.player_id ?? null,
      team_id: body.team_id ?? null,
      quarter: body.quarter ?? game.current_quarter,
      clock_seconds: body.clock_seconds ?? null,
    })
    .select('id')
    .single()) as { data: { id: string } | null; error: { message: string } | null }

  if (error || !event)
    return NextResponse.json({ error: error?.message ?? 'Insert failed.' }, { status: 500 })

  return NextResponse.json({ eventId: event.id }, { status: 201 })
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params
  const admin = createAdminClient()
  const q = admin as Q

  let body: { token?: string; eventId?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  if (!body.token) return NextResponse.json({ error: 'Token required.' }, { status: 401 })
  if (!body.eventId) return NextResponse.json({ error: 'eventId required.' }, { status: 400 })

  const game = await validateToken(gameId, body.token)
  if (!game) return NextResponse.json({ error: 'Invalid token or game not found.' }, { status: 403 })

  const { error } = await (q
    .from('game_events')
    .delete()
    .eq('id', body.eventId)
    .eq('game_id', gameId)) // safety: ensure event belongs to this game

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
