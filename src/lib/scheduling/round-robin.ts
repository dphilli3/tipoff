// ============================================================
// Round-Robin Schedule Generator
// Standard circle method — O(n²) time, produces balanced schedule
// ============================================================

export interface ScheduleSlot {
  round: number
  homeTeamIndex: number
  awayTeamIndex: number // -1 = BYE
}

/**
 * Generate a round-robin schedule using the circle algorithm.
 * Returns an array of rounds, each containing matchups.
 *
 * For N teams (even): N-1 rounds, N/2 games per round.
 * For N teams (odd): N rounds, (N-1)/2 games + 1 BYE per round.
 */
export function generateRoundRobin(teamCount: number): ScheduleSlot[][] {
  const hasBye = teamCount % 2 !== 0
  const n = hasBye ? teamCount + 1 : teamCount // pad to even
  const rounds: ScheduleSlot[][] = []

  // Initialize the "wheel" — indices 0..n-1, where n-1 is the fixed pin
  const teams = Array.from({ length: n }, (_, i) => i)
  const fixed = n - 1

  for (let round = 0; round < n - 1; round++) {
    const matchups: ScheduleSlot[] = []

    for (let i = 0; i < n / 2; i++) {
      const home = teams[i]
      const away = teams[n - 1 - i]

      // Skip BYE games (index n-1 is phantom when teamCount was odd)
      if (hasBye && (home === n - 1 || away === n - 1)) continue

      matchups.push({
        round: round + 1,
        homeTeamIndex: home,
        awayTeamIndex: away,
      })
    }

    rounds.push(matchups)

    // Rotate all except fixed pin
    const last = teams[n - 2]
    for (let i = n - 2; i > 0; i--) {
      teams[i] = teams[i - 1]
    }
    teams[1] = last
  }

  return rounds
}

/**
 * Convert round-robin slots to game objects ready for DB insertion.
 * @param teamIds - Array of team UUIDs in seeding order
 * @param slots - Output from generateRoundRobin
 * @param options - Scheduling constraints
 */
export function buildGameSchedule(
  leagueId: string,
  teamIds: string[],
  slots: ScheduleSlot[],
  options: {
    startDate: Date
    gameIntervalMinutes: number
    gamesPerDay: number
    venueId?: string
    courts?: string[]
  }
): Array<{
  league_id: string
  home_team_id: string
  away_team_id: string
  venue_id?: string
  court?: string
  scheduled_at: string
  status: 'scheduled'
}> {
  const { startDate, gameIntervalMinutes, gamesPerDay, venueId, courts = ['Court 1'] } = options
  const allSlots = slots.flat()
  const games = []

  let gameIndex = 0
  let currentDate = new Date(startDate)

  for (const slot of allSlots) {
    if (slot.awayTeamIndex === -1) continue // skip BYEs

    const dayOffset = Math.floor(gameIndex / gamesPerDay)
    const slotInDay = gameIndex % gamesPerDay

    const scheduledAt = new Date(currentDate)
    scheduledAt.setDate(scheduledAt.getDate() + dayOffset * 7) // weekly
    scheduledAt.setMinutes(scheduledAt.getMinutes() + slotInDay * gameIntervalMinutes)

    const court = courts[slotInDay % courts.length]

    games.push({
      league_id: leagueId,
      home_team_id: teamIds[slot.homeTeamIndex],
      away_team_id: teamIds[slot.awayTeamIndex],
      venue_id: venueId,
      court,
      scheduled_at: scheduledAt.toISOString(),
      status: 'scheduled' as const,
    })

    gameIndex++
  }

  return games
}
