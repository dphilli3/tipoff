/**
 * POST /api/leagues/[id]/teams
 * Creates a single team in the league's default division.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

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

  let body: { name?: string; shortName?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const name = body.name?.trim()
  if (!name) return NextResponse.json({ error: 'Team name is required.' }, { status: 400 })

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

  /* ── Get default division ─────────────────────────────────────────────── */
  const { data: division } = (await q
    .from('divisions')
    .select('id')
    .eq('league_id', leagueId)
    .single()) as { data: { id: string } | null }

  if (!division)
    return NextResponse.json({ error: 'No division found.' }, { status: 400 })

  /* ── Insert team ──────────────────────────────────────────────────────── */
  const { data: team, error } = (await q
    .from('teams')
    .insert({
      division_id: division.id,
      name,
      short_name: body.shortName?.trim() || null,
      color_primary: '#3b82f6',
      wins: 0,
      losses: 0,
      draws: 0,
      points_for: 0,
      points_against: 0,
    })
    .select('id, name')
    .single()) as { data: { id: string; name: string } | null; error: { message: string } | null }

  if (error || !team)
    return NextResponse.json({ error: error?.message ?? 'Insert failed.' }, { status: 500 })

  return NextResponse.json(team, { status: 201 })
}
