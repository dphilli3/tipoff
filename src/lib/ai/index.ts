import 'server-only'

// ============================================================
// Anthropic AI utilities
// - Game recap generation (claude-sonnet-4-6)
// - Scorebook photo OCR (Claude Vision)
// ============================================================

import Anthropic from '@anthropic-ai/sdk'
import type { BoxScoreRow, GameWithTeams } from '@/types/database'

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

/* ─── Game Recap ─────────────────────────────────────────────────────────── */

export async function generateGameRecap({
  game,
  homeBoxScore,
  awayBoxScore,
  leagueName,
}: {
  game: GameWithTeams
  homeBoxScore: BoxScoreRow[]
  awayBoxScore: BoxScoreRow[]
  leagueName: string
}) {
  const homeTeam = game.home_team
  const awayTeam = game.away_team
  const allPlayers = [...homeBoxScore, ...awayBoxScore]
  const starPlayer = allPlayers.sort((a, b) => b.points - a.points)[0]

  const boxSummary = (rows: BoxScoreRow[]) =>
    rows
      .sort((a, b) => b.points - a.points)
      .slice(0, 5)
      .map((r) => `${r.player_name}: ${r.points}pts, ${r.rebounds_total}reb, ${r.assists}ast`)
      .join('\n')

  const prompt = `You are a sports writer for a grassroots basketball league. Write an engaging, concise game recap.

GAME: ${homeTeam.name} ${game.home_score} — ${awayTeam.name} ${game.away_score}
LEAGUE: ${leagueName}

HOME TEAM (${homeTeam.name}) TOP PERFORMERS:
${boxSummary(homeBoxScore)}

AWAY TEAM (${awayTeam.name}) TOP PERFORMERS:
${boxSummary(awayBoxScore)}

Write a JSON response with exactly these fields:
{
  "headline": "A punchy 8-12 word headline capturing the key story",
  "body": "3-4 paragraphs (150-250 words total). Use player names. Highlight the star. Capture the drama.",
  "star_player_name": "${starPlayer?.player_name ?? 'Unknown'}"
}

Rules: No fluff. Be specific. Grassroots basketball voice — not ESPN, but not boring. Only reference what's in the box score.`

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''

  try {
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim()
    return JSON.parse(cleaned) as {
      headline: string
      body: string
      star_player_name: string
    }
  } catch {
    throw new Error('Failed to parse AI recap response')
  }
}

/* ─── Scorebook OCR ──────────────────────────────────────────────────────── */

export async function extractScorebook(imageBase64: string, mediaType: string) {
  const prompt = `You are extracting basketball game stats from a handwritten scorebook photo.

Extract all player stats you can read. Return a JSON object with this structure:
{
  "confidence": 0.0-1.0,
  "flagged_fields": ["list any fields that were unclear or hard to read"],
  "teams": [
    {
      "team_name": "string or null if unclear",
      "players": [
        {
          "number": "jersey number or null",
          "name": "player name or null",
          "points": 0,
          "rebounds": 0,
          "assists": 0,
          "steals": 0,
          "blocks": 0,
          "fouls": 0,
          "fg_made": 0,
          "fg_attempted": 0,
          "ft_made": 0,
          "ft_attempted": 0
        }
      ]
    }
  ],
  "final_score": { "home": null, "away": null }
}

Be conservative — if you can't read a number clearly, use null rather than guessing.`

  const message = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 2000,
    messages: [
      {
        role: 'user',
        content: [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/webp',
              data: imageBase64,
            },
          },
          { type: 'text', text: prompt },
        ],
      },
    ],
  })

  const text = message.content[0].type === 'text' ? message.content[0].text : ''
  const cleaned = text.replace(/```json\n?|\n?```/g, '').trim()
  return JSON.parse(cleaned)
}
