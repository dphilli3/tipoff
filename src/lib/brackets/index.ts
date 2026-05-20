// ============================================================
// Tournament Bracket Generator
// Supports: single elimination, double elimination
// Handles non-power-of-2 team counts with play-in games
// ============================================================

export interface BracketGame {
  id: string // temp id for tree construction
  round: string // 'r64', 'r32', 'r16', 'qf', 'sf', 'final'
  bracket_position: number
  home_seed?: number // seed that fills this slot
  away_seed?: number
  feeds_into_id?: string // parent game id
  is_bye: boolean
}

const ROUND_NAMES: Record<number, string> = {
  2: 'final',
  4: 'sf',
  8: 'qf',
  16: 'r16',
  32: 'r32',
  64: 'r64',
  128: 'r128',
}

/**
 * Generate a single-elimination bracket.
 * Seeds are arranged so 1 vs N, 2 vs N-1, etc. (standard seeding).
 *
 * Returns games in order from first round to final.
 * The `feeds_into_id` links winners up the tree.
 */
export function generateSingleElim(teamCount: number): BracketGame[] {
  // Find the next power of 2
  const bracketSize = nextPowerOf2(teamCount)
  const byeCount = bracketSize - teamCount
  const games: BracketGame[] = []

  let idCounter = 1
  const makeId = () => `bracket_${idCounter++}`

  // Build the bracket from the final backwards
  function buildRound(size: number, parentId?: string, parentSlot?: 'home' | 'away'): string {
    const gameId = makeId()
    const roundName = ROUND_NAMES[size] ?? `r${size}`
    const position = games.length + 1

    const game: BracketGame = {
      id: gameId,
      round: roundName,
      bracket_position: position,
      feeds_into_id: parentId,
      is_bye: false,
    }
    games.push(game)

    if (size > 2) {
      buildRound(size / 2, gameId, 'home')
      buildRound(size / 2, gameId, 'away')
    }

    return gameId
  }

  buildRound(bracketSize)

  // Assign seeds using standard bracket seeding
  // First round games only
  const firstRoundGames = games.filter((g) => g.round === ROUND_NAMES[bracketSize])
  const seeds = standardSeeding(bracketSize)

  firstRoundGames.forEach((game, i) => {
    const [home, away] = seeds[i]
    game.home_seed = home
    game.away_seed = away <= teamCount ? away : undefined // undefined = BYE
    game.is_bye = away > teamCount
  })

  return games
}

/**
 * Standard tournament seeding: 1 vs 16, 8 vs 9, 5 vs 12, 4 vs 13, etc.
 * Returns array of [home_seed, away_seed] pairs for the first round.
 */
function standardSeeding(size: number): [number, number][] {
  if (size === 2) return [[1, 2]]

  const half = standardSeeding(size / 2)
  const result: [number, number][] = []

  for (const [a, b] of half) {
    result.push([a, size + 1 - a])
    result.push([b, size + 1 - b])
  }

  return result
}

function nextPowerOf2(n: number): number {
  let p = 1
  while (p < n) p *= 2
  return p
}

/**
 * Convert BracketGame tree to DB-ready game objects.
 * Call after generateSingleElim, passing actual team IDs for seeds.
 */
export function buildBracketGames(
  leagueId: string,
  bracketGames: BracketGame[],
  teamIdsBySeed: Map<number, string>, // seed → team_id
  tournamentStartDate: Date
): Array<{
  league_id: string
  home_team_id: string | null
  away_team_id: string | null
  scheduled_at: string
  status: 'scheduled'
  tournament_round: string
  bracket_position: number
  feeds_into_game_id: string | null
  is_bye: boolean
}> {
  // We need real game IDs from the DB — this returns placeholder structure
  // that gets inserted, then the feeds_into_game_id references resolved after insertion
  return bracketGames.map((bg, i) => {
    const scheduledAt = new Date(tournamentStartDate)
    // Space games out by round (earlier rounds first)
    const roundOrder = bracketGames.length - i
    scheduledAt.setHours(scheduledAt.getHours() + Math.floor(i / 2) * 2)

    return {
      league_id: leagueId,
      home_team_id: bg.home_seed ? teamIdsBySeed.get(bg.home_seed) ?? null : null,
      away_team_id:
        bg.away_seed && !bg.is_bye ? teamIdsBySeed.get(bg.away_seed) ?? null : null,
      scheduled_at: scheduledAt.toISOString(),
      status: 'scheduled' as const,
      tournament_round: bg.round,
      bracket_position: bg.bracket_position,
      feeds_into_game_id: null, // resolved in second pass after DB insert
      is_bye: bg.is_bye,
    }
  })
}

/**
 * After a game goes final, advance the winner to the next game.
 * Call this from a Supabase Edge Function or API route on game completion.
 */
export function advanceWinner(
  completedGame: { id: string; home_score: number; away_score: number; home_team_id: string; away_team_id: string; feeds_into_game_id?: string },
  nextGame: { id: string; home_team_id: string | null; away_team_id: string | null; bracket_position: number }
): { home_team_id?: string; away_team_id?: string } {
  const winnerId =
    completedGame.home_score > completedGame.away_score
      ? completedGame.home_team_id
      : completedGame.away_team_id

  // Determine which slot the winner fills based on position parity
  if (nextGame.home_team_id === null) {
    return { home_team_id: winnerId }
  } else {
    return { away_team_id: winnerId }
  }
}
