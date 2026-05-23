'use server'

/**
 * Note on Supabase typing: hand-crafted Database types in this project
 * don't satisfy supabase-js v2.45's GenericTable/GenericSchema constraints,
 * so query results are cast explicitly (the same pattern used throughout
 * the codebase). Runtime behavior is unaffected.
 */

import { createClient } from '@/lib/supabase/server'
import type { LeagueType, LeagueFormat, StatDetail } from '@/types/database'

function toSlug(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 60)
}

export type CreateLeagueInput = {
  orgName?: string
  name: string
  leagueType: LeagueType
  format: LeagueFormat
  seasonStart: string | null
  seasonEnd: string | null
  quarterCount: number
  gameLengthMinutes: number
  statDetail: StatDetail
}

export type CreateLeagueResult =
  | { ok: true; leagueId: string }
  | { ok: false; error: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyClient = ReturnType<typeof createClient> extends Promise<infer C> ? C : never
// Cast the client to bypass SDK generic constraints while keeping runtime safety
function db(supabase: AnyClient) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return supabase as any
}

export async function createLeague(
  input: CreateLeagueInput
): Promise<CreateLeagueResult> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { ok: false, error: 'Not authenticated.' }

  /* ── Get or create org ─────────────────────────────────────────────── */
  const { data: existingOrg } = (await db(supabase)
    .from('organizations')
    .select('id')
    .eq('owner_user_id', user.id)
    .single()) as { data: { id: string } | null; error: unknown }

  let orgId: string

  if (existingOrg) {
    orgId = existingOrg.id
  } else {
    if (!input.orgName?.trim())
      return { ok: false, error: 'Organization name is required.' }

    const { data: newOrg, error } = (await db(supabase)
      .from('organizations')
      .insert({
        name: input.orgName.trim(),
        slug: toSlug(input.orgName),
        owner_user_id: user.id,
        stripe_account_id: null,
        stripe_charges_enabled: false,
        logo_url: null,
        primary_color: '#ff4d2e',
        subscription_tier: 'free',
        subscription_status: 'active',
      })
      .select('id')
      .single()) as { data: { id: string } | null; error: { message: string } | null }

    if (error) return { ok: false, error: error.message }
    if (!newOrg) return { ok: false, error: 'Failed to create organization.' }
    orgId = newOrg.id
  }

  /* ── Create league ──────────────────────────────────────────────────── */
  const { data: league, error: leagueError } = (await db(supabase)
    .from('leagues')
    .insert({
      organization_id: orgId,
      name: input.name.trim(),
      slug: toSlug(input.name),
      league_type: input.leagueType,
      format: input.format,
      stat_detail: input.statDetail,
      game_length_minutes: input.gameLengthMinutes,
      quarter_count: input.quarterCount,
      season_start: input.seasonStart,
      season_end: input.seasonEnd,
      registration_open: false,
      registration_fee_cents: 0,
      platform_fee_tier: 'standard',
      is_public: true,
      roster_public: true,
      cover_image_url: null,
      description: null,
      rules_url: null,
      prize_pool_cents: 0,
    })
    .select('id')
    .single()) as { data: { id: string } | null; error: { message: string } | null }

  if (leagueError) return { ok: false, error: leagueError.message }
  if (!league) return { ok: false, error: 'Failed to create league.' }

  /* ── Create default division ────────────────────────────────────────── */
  await db(supabase).from('divisions').insert({
    league_id: league.id,
    name: 'Default',
    max_roster_size: 15,
  })

  return { ok: true, leagueId: league.id }
}
