/**
 * Seed a demo org + league for demos.
 * Run: node scripts/seed-demo.mjs
 */
import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://vrrsgvvqfdotfzbfhorg.supabase.co'
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SERVICE_ROLE_KEY) {
  // Try reading from .env.local
  const { readFileSync } = await import('fs')
  const env = readFileSync('.env.local', 'utf8')
  const match = env.match(/SUPABASE_SERVICE_ROLE_KEY=(.+)/)
  if (match) process.env.SUPABASE_SERVICE_ROLE_KEY = match[1].trim()
}

const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!key) {
  console.error('SUPABASE_SERVICE_ROLE_KEY not found')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, key, {
  auth: { autoRefreshToken: false, persistSession: false },
})

const OWNER_USER_ID = 'eeb6eddd-10ce-400a-923d-185381bc715a'

async function upsertOrg() {
  const { data: existing } = await supabase
    .from('organizations')
    .select('id')
    .eq('slug', 'south-side-hoops')
    .single()

  if (existing) {
    console.log('  ✓ Org exists:', existing.id)
    return existing
  }

  const { data, error } = await supabase.from('organizations').insert({
    name: 'South Side Hoops',
    slug: 'south-side-hoops',
    owner_user_id: OWNER_USER_ID,
    stripe_account_id: null,
    stripe_charges_enabled: false,
    logo_url: null,
    primary_color: '#ff4d2e',
    subscription_tier: 'free',
    subscription_status: 'active',
  }).select().single()

  if (error) throw new Error(`Org insert: ${error.message}`)
  console.log('  ✓ Org created:', data.id)
  return data
}

async function upsertLeague(orgId) {
  const { data: existing } = await supabase
    .from('leagues')
    .select('id')
    .eq('organization_id', orgId)
    .eq('slug', 'mens-spring-2026')
    .single()

  if (existing) {
    console.log('  ✓ League exists:', existing.id)
    return existing
  }

  const { data, error } = await supabase.from('leagues').insert({
    organization_id: orgId,
    name: "Men's Spring League 2026",
    slug: 'mens-spring-2026',
    league_type: 'season',
    format: 'round_robin',
    stat_detail: 'standard',
    game_length_minutes: 40,
    quarter_count: 4,
    season_start: '2026-04-05',
    season_end: '2026-07-20',
    registration_open: false,
    registration_fee_cents: 0,
    platform_fee_tier: 'standard',
    is_public: true,
    roster_public: true,
    cover_image_url: null,
    prize_pool_cents: 0,
    description: "Chicago's premier rec league. 8 teams, 10-week season, AI-powered game recaps.",
    rules_url: null,
  }).select().single()

  if (error) throw new Error(`League insert: ${error.message}`)
  console.log('  ✓ League created:', data.id)
  return data
}

async function upsertDivision(leagueId) {
  const { data: existing } = await supabase
    .from('divisions')
    .select('id')
    .eq('league_id', leagueId)
    .single()

  if (existing) {
    console.log('  ✓ Division exists:', existing.id)
    return existing
  }

  const { data, error } = await supabase.from('divisions').insert({
    league_id: leagueId,
    name: "Men's Open",
    age_group: null,
    gender: 'M',
    max_roster_size: 12,
  }).select().single()

  if (error) throw new Error(`Division insert: ${error.message}`)
  console.log('  ✓ Division created:', data.id)
  return data
}

async function upsertTeams(divisionId) {
  const { data: existing } = await supabase
    .from('teams')
    .select('id, name')
    .eq('division_id', divisionId)

  if (existing && existing.length > 0) {
    console.log(`  ✓ ${existing.length} teams exist`)
    return existing
  }

  const teamDefs = [
    { name: 'Bulls Elite',           wins: 7, losses: 1, pf: 692, pa: 601 },
    { name: 'Lakefront Ballers',     wins: 6, losses: 2, pf: 654, pa: 612 },
    { name: 'South Loop Shooters',   wins: 5, losses: 3, pf: 631, pa: 619 },
    { name: 'Wicker Park Warriors',  wins: 4, losses: 4, pf: 598, pa: 603 },
    { name: 'Pilsen Playmakers',     wins: 3, losses: 5, pf: 577, pa: 624 },
    { name: 'Hyde Park Hoopers',     wins: 2, losses: 6, pf: 553, pa: 648 },
    { name: 'Lincoln Park Legends',  wins: 1, losses: 7, pf: 531, pa: 668 },
    { name: 'Bridgeport Ballers',    wins: 0, losses: 8, pf: 498, pa: 689 },
  ]

  const { data, error } = await supabase.from('teams').insert(
    teamDefs.map((t) => ({
      division_id: divisionId,
      name: t.name,
      short_name: null,
      logo_url: null,
      color_primary: '#ff4d2e',
      manager_user_id: null,
      seed: null,
      wins: t.wins,
      losses: t.losses,
      draws: 0,
      points_for: t.pf,
      points_against: t.pa,
    }))
  ).select()

  if (error) throw new Error(`Teams insert: ${error.message}`)
  console.log(`  ✓ ${data.length} teams created`)
  return data
}

async function upsertGames(leagueId, teams) {
  const { data: existing } = await supabase
    .from('games')
    .select('id')
    .eq('league_id', leagueId)

  if (existing && existing.length > 0) {
    console.log(`  ✓ ${existing.length} games exist — skipping`)
    return
  }

  const byName = Object.fromEntries(teams.map((t) => [t.name, t.id]))
  const now = new Date()

  function gameDate(daysOffset, hour = 19) {
    const d = new Date(now)
    d.setDate(d.getDate() + daysOffset)
    d.setHours(hour, 0, 0, 0)
    return d.toISOString()
  }

  function token() {
    return crypto.randomUUID().replace(/-/g, '')
  }

  const gameInserts = [
    // Recent finals
    { home: 'Bulls Elite',          away: 'Lakefront Ballers',    hs: 88, as: 76, days: -7  },
    { home: 'South Loop Shooters',  away: 'Pilsen Playmakers',    hs: 74, as: 68, days: -7  },
    { home: 'Wicker Park Warriors', away: 'Hyde Park Hoopers',    hs: 71, as: 65, days: -14 },
    { home: 'Bulls Elite',          away: 'Wicker Park Warriors', hs: 92, as: 80, days: -14 },
    { home: 'Lakefront Ballers',    away: 'South Loop Shooters',  hs: 83, as: 79, days: -21 },
    // Upcoming
    { home: 'Bulls Elite',          away: 'South Loop Shooters',  days: 3  },
    { home: 'Lakefront Ballers',    away: 'Pilsen Playmakers',    days: 3  },
    { home: 'Wicker Park Warriors', away: 'Hyde Park Hoopers',    days: 7  },
    { home: 'Lincoln Park Legends', away: 'Bridgeport Ballers',   days: 7  },
    { home: 'Hyde Park Hoopers',    away: 'Bulls Elite',          days: 10 },
  ].map((g) => ({
    league_id: leagueId,
    home_team_id: byName[g.home] ?? null,
    away_team_id: byName[g.away] ?? null,
    venue_id: null,
    court: null,
    scheduled_at: gameDate(g.days),
    status: g.hs != null ? 'final' : 'scheduled',
    home_score: g.hs ?? 0,
    away_score: g.as ?? 0,
    current_quarter: g.hs != null ? 4 : 1,
    clock_seconds_remaining: null,
    home_q1: 0, home_q2: 0, home_q3: 0, home_q4: 0,
    away_q1: 0, away_q2: 0, away_q3: 0, away_q4: 0,
    home_ot: null, away_ot: null,
    scorekeeper_user_id: null,
    scorekeeper_link_token: token(),
    scorekeeper_started_at: null,
    tournament_round: null, bracket_position: null,
    feeds_into_game_id: null, feeds_into_slot: null,
  }))

  const { data, error } = await supabase.from('games').insert(gameInserts).select()
  if (error) throw new Error(`Games insert: ${error.message}`)
  console.log(`  ✓ ${data.length} games created`)
}

async function run() {
  console.log('🏀 Seeding demo data...\n')
  const org      = await upsertOrg()
  const league   = await upsertLeague(org.id)
  const division = await upsertDivision(league.id)
  const teams    = await upsertTeams(division.id)
  await upsertGames(league.id, teams)

  console.log('\n✅ Done!')
  console.log(`   → http://localhost:3000/south-side-hoops/mens-spring-2026`)
}

run().catch((err) => { console.error('\n❌', err.message); process.exit(1) })
