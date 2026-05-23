/**
 * POST /api/games/[gameId]/token
 * Regenerate the scorekeeper token + PIN. Director-only (requires session auth).
 * Invalidates the old token immediately — any scorekeeper with the old URL loses access.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient, createAdminClient } from '@/lib/supabase/server'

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
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params
  const supabase = await createClient()
  const admin = createAdminClient()

  // Must be a logged-in director
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Verify the director owns the org that owns this game's league
  const { data: game } = (await (admin as Q)
    .from('games')
    .select('id, league_id')
    .eq('id', gameId)
    .single()) as { data: { id: string; league_id: string } | null }

  if (!game) return NextResponse.json({ error: 'Game not found.' }, { status: 404 })

  const { data: league } = (await (admin as Q)
    .from('leagues')
    .select('organization_id')
    .eq('id', game.league_id)
    .single()) as { data: { organization_id: string } | null }

  if (!league) return NextResponse.json({ error: 'League not found.' }, { status: 404 })

  const { data: org } = (await (admin as Q)
    .from('organizations')
    .select('id')
    .eq('id', league.organization_id)
    .eq('owner_user_id', user.id)
    .single()) as { data: { id: string } | null }

  if (!org) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })

  const newToken = randomToken()
  const newPin = randomPin()

  const { error } = await (admin as Q)
    .from('games')
    .update({ scorekeeper_link_token: newToken, scorekeeper_link_pin: newPin })
    .eq('id', gameId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ token: newToken, pin: newPin })
}
