/**
 * POST /api/leagues/[id]/import
 *
 * Bulk-imports teams + players from a parsed CSV payload.
 * Body: { rows: ImportRow[] }
 *
 * Each row: { teamName, playerName, jerseyNumber?, position? }
 *
 * Flow:
 *  1. Verify caller owns the league's org
 *  2. Get the league's default division
 *  3. Group rows by team name
 *  4. Insert teams → players → team_members
 */

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export interface ImportRow {
  teamName: string
  playerName: string
  jerseyNumber: number | null
  position: string | null
}

export interface ImportResult {
  teamsCreated: number
  playersCreated: number
  errors: string[]
}

// Supabase hand-crafted types don't satisfy v2.45 GenericTable constraints;
// cast to any and type results explicitly (same pattern used throughout).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: leagueId } = await params
  const supabase = await createClient()
  const q = supabase as Q

  /* ── Auth ─────────────────────────────────────────────────────────────── */
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  /* ── Parse body ───────────────────────────────────────────────────────── */
  let rows: ImportRow[]
  try {
    const body = await req.json()
    rows = Array.isArray(body.rows) ? body.rows : []
    if (rows.length === 0) {
      return NextResponse.json({ error: 'No rows to import.' }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  /* ── Verify ownership ─────────────────────────────────────────────────── */
  const { data: league } = (await q
    .from('leagues')
    .select('organization_id')
    .eq('id', leagueId)
    .single()) as { data: { organization_id: string } | null }

  if (!league) {
    return NextResponse.json({ error: 'League not found.' }, { status: 404 })
  }

  const { data: org } = (await q
    .from('organizations')
    .select('id')
    .eq('id', league.organization_id)
    .eq('owner_user_id', user.id)
    .single()) as { data: { id: string } | null }

  if (!org) {
    return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
  }

  /* ── Get default division ─────────────────────────────────────────────── */
  const { data: division } = (await q
    .from('divisions')
    .select('id')
    .eq('league_id', leagueId)
    .single()) as { data: { id: string } | null }

  if (!division) {
    return NextResponse.json(
      { error: 'No division found for this league.' },
      { status: 400 }
    )
  }

  /* ── Group rows by team ───────────────────────────────────────────────── */
  const teamMap = new Map<string, ImportRow[]>()
  for (const row of rows) {
    const key = row.teamName.trim()
    if (!key) continue
    if (!teamMap.has(key)) teamMap.set(key, [])
    teamMap.get(key)!.push(row)
  }

  const result: ImportResult = { teamsCreated: 0, playersCreated: 0, errors: [] }

  /* ── Insert teams + players ───────────────────────────────────────────── */
  for (const [teamName, teamRows] of teamMap) {
    // Insert team
    const { data: team, error: teamErr } = (await q
      .from('teams')
      .insert({
        division_id: division.id,
        name: teamName,
        color_primary: '#3b82f6',
        wins: 0,
        losses: 0,
        draws: 0,
        points_for: 0,
        points_against: 0,
      })
      .select('id')
      .single()) as { data: { id: string } | null; error: { message: string } | null }

    if (teamErr || !team) {
      result.errors.push(`Team "${teamName}": ${teamErr?.message ?? 'insert failed'}`)
      continue
    }
    result.teamsCreated++

    // Insert each player + team_member link
    for (const row of teamRows) {
      const playerName = row.playerName.trim()
      if (!playerName) continue

      const { data: player, error: playerErr } = (await q
        .from('players')
        .insert({
          full_name: playerName,
          display_name: playerName,
          position: row.position?.trim() || null,
        })
        .select('id')
        .single()) as { data: { id: string } | null; error: { message: string } | null }

      if (playerErr || !player) {
        result.errors.push(
          `Player "${playerName}" (${teamName}): ${playerErr?.message ?? 'insert failed'}`
        )
        continue
      }

      await q.from('team_members').insert({
        team_id: team.id,
        player_id: player.id,
        jersey_number: row.jerseyNumber ?? null,
        is_starter: false,
      })

      result.playersCreated++
    }
  }

  return NextResponse.json(result, { status: 200 })
}
