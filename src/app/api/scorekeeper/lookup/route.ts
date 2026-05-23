/**
 * POST /api/scorekeeper/lookup
 * Look up a game by 6-digit PIN. Returns the scorekeeper token so the client
 * can redirect to /scorekeeper/[token]. No auth required.
 *
 * body: { pin: string }
 */
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Q = any

export async function POST(req: NextRequest) {
  let body: { pin?: string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const pin = body.pin?.trim()
  if (!pin || !/^\d{6}$/.test(pin))
    return NextResponse.json({ error: 'PIN must be 6 digits.' }, { status: 400 })

  const admin = createAdminClient()

  // Find a game with this PIN that's within its active window
  // (scheduled_at - 2h) to (scheduled_at + 4h) — generous window for gym delays
  const { data: games } = (await (admin as Q)
    .from('games')
    .select('id, scorekeeper_link_token, scheduled_at, status')
    .eq('scorekeeper_link_pin', pin)
    .in('status', ['scheduled', 'in_progress'])
    .order('scheduled_at', { ascending: true })) as {
    data: { id: string; scorekeeper_link_token: string; scheduled_at: string; status: string }[] | null
  }

  if (!games || games.length === 0)
    return NextResponse.json({ error: 'No active game found for that PIN.' }, { status: 404 })

  // Pick the game closest to now within the valid window
  const now = Date.now()
  const WINDOW_BEFORE = 2 * 60 * 60 * 1000  // 2 hours before tip
  const WINDOW_AFTER  = 4 * 60 * 60 * 1000  // 4 hours after tip (gym delays happen)

  const active = games.find((g) => {
    const tip = new Date(g.scheduled_at).getTime()
    return now >= tip - WINDOW_BEFORE && now <= tip + WINDOW_AFTER
  })

  if (!active)
    return NextResponse.json(
      { error: 'PIN found but game is outside its active window. Check the time or ask the director.' },
      { status: 404 }
    )

  return NextResponse.json({ token: active.scorekeeper_link_token })
}
