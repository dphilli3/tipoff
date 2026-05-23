/**
 * PATCH /api/leagues/[id]
 * Updates editable league settings: name, dates, visibility.
 */
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: leagueId } = await params
  const supabase = await createClient()
  const q = supabase as Q

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: { name?: string; seasonStart?: string | null; seasonEnd?: string | null; isPublic?: boolean }
  try { body = await req.json() }
  catch { return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 }) }

  if (!body.name?.trim()) return NextResponse.json({ error: 'Name is required.' }, { status: 400 })

  // Verify ownership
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

  const { error } = await q.from('leagues').update({
    name: body.name.trim(),
    season_start: body.seasonStart ?? null,
    season_end: body.seasonEnd ?? null,
    is_public: body.isPublic ?? true,
  }).eq('id', leagueId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
