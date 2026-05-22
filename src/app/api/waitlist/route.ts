/**
 * POST /api/waitlist
 *
 * Inserts an email into the `waitlist` table.
 * Rate-limited by Supabase RLS (anyone can insert, dedup via unique constraint).
 */
import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const email: string = (body.email ?? '').trim().toLowerCase()

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Invalid email address.' }, { status: 400 })
    }

    const supabase = createAdminClient()

    const payload: { email: string; source: string } = {
      email,
      source: body.source ?? 'landing_page',
    }

    const { error } = await supabase
      .from('waitlist')
      .insert(payload as never)

    if (error) {
      // 23505 = unique_violation — already on the list
      if (error.code === '23505') {
        return NextResponse.json({ message: "You're already on the list!" }, { status: 200 })
      }
      console.error('[waitlist] insert error', error)
      return NextResponse.json({ error: 'Something went wrong. Try again.' }, { status: 500 })
    }

    return NextResponse.json({ message: "You're on the list! We'll be in touch." }, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 })
  }
}
