/**
 * PATCH /api/games/[gameId]/status
 * Control game flow: start game, advance quarter, end game.
 * Token-authenticated — no session required.
 *
 * body: { token, action: 'start_game' | 'next_quarter' | 'end_game' }
 */
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

interface GameRow {
  id: string
  status: string
  current_quarter: number
  scorekeeper_link_token: string
  quarter_count: number // from leagues via join, or default 4
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params
  const admin = createAdminClient()
  const q = admin as Q

  let body: { token?: string; action?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  if (!body.token) return NextResponse.json({ error: 'Token required.' }, { status: 401 })

  // Validate token
  const { data: game } = (await q
    .from('games')
    .select('id, status, current_quarter, scorekeeper_link_token')
    .eq('id', gameId)
    .eq('scorekeeper_link_token', body.token)
    .single()) as { data: GameRow | null }

  if (!game) return NextResponse.json({ error: 'Invalid token or game not found.' }, { status: 403 })

  let update: Record<string, unknown> = {}

  switch (body.action) {
    case 'start_game':
      if (game.status !== 'scheduled')
        return NextResponse.json({ error: 'Game already started.' }, { status: 400 })
      update = { status: 'in_progress', current_quarter: 1, scorekeeper_started_at: new Date().toISOString() }
      break

    case 'next_quarter': {
      if (game.status !== 'in_progress')
        return NextResponse.json({ error: 'Game is not in progress.' }, { status: 400 })
      const next = game.current_quarter + 1
      update = { current_quarter: next }
      break
    }

    case 'end_game':
      if (game.status !== 'in_progress')
        return NextResponse.json({ error: 'Game is not in progress.' }, { status: 400 })
      update = { status: 'final' }
      break

    default:
      return NextResponse.json({ error: 'Invalid action.' }, { status: 400 })
  }

  const { data: updated, error } = (await q
    .from('games')
    .update(update)
    .eq('id', gameId)
    .select('id, status, current_quarter')
    .single()) as { data: { id: string; status: string; current_quarter: number } | null; error: { message: string } | null }

  if (error || !updated)
    return NextResponse.json({ error: error?.message ?? 'Update failed.' }, { status: 500 })

  return NextResponse.json(updated)
}
