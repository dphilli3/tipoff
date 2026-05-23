/**
 * POST /api/leagues/[id]/games
 * Creates a single scheduled game.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

function randomToken() {
  return crypto.randomUUID().replace(/-/g, '')
}

function randomPin() {
  return String(Math.floor(Math.random() * 1_000_000)).padStart(6, '0')
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: leagueId } = await params
  const supabase = await createClient()
  const q = supabase as Q

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: {
    homeTeamId?: string | null
    awayTeamId?: string | null
    scheduledAt?: string
    court?: string
  }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  if (!body.scheduledAt)
    return NextResponse.json({ error: 'Game date/time is required.' }, { status: 400 })

  /* ── Verify ownership ─────────────────────────────────────────────────── */
  const { data: league } = (await q
    .from('leagues')
    .select('organization_id')
    .eq('id', leagueId)
    .single()) as { data: { organization_id: string } | null }

  if (!league) return NextResponse.json({ error: 'League not found.' }, { status: 404 })

  const { data: org } = (await q
    .from('organizations')
    .select('id')
    .eq('id', league.organization_id)
    .eq('owner_user_id', user.id)
    .single()) as { data: { id: string } | null }

  if (!org) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })

  /* ── Insert game ──────────────────────────────────────────────────────── */
  const { data: game, error } = (await q
    .from('games')
    .insert({
      league_id: leagueId,
      home_team_id: body.homeTeamId || null,
      away_team_id: body.awayTeamId || null,
      scheduled_at: body.scheduledAt,
      court: body.court?.trim() || null,
      status: 'scheduled',
      home_score: 0,
      away_score: 0,
      current_quarter: 1,
      home_q1: 0, home_q2: 0, home_q3: 0, home_q4: 0,
      away_q1: 0, away_q2: 0, away_q3: 0, away_q4: 0,
      scorekeeper_link_token: randomToken(),
      scorekeeper_link_pin: randomPin(),
    })
    .select('id')
    .single()) as { data: { id: string } | null; error: { message: string } | null }

  if (error || !game)
    return NextResponse.json({ error: error?.message ?? 'Insert failed.' }, { status: 500 })

  return NextResponse.json(game, { status: 201 })
}
