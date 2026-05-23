'use client'

/**
 * Quick-add game form — stays open after each submission so directors
 * can add an entire bracket's worth of games without navigating away.
 */

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, Check, Calendar } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils/cn'

interface Team {
  id: string
  name: string
}

interface AddedGame {
  id: string
  label: string
}

export function AddGameForm({
  leagueId,
  teams,
}: {
  leagueId: string
  teams: Team[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [homeTeamId, setHomeTeamId] = useState<string>('')
  const [awayTeamId, setAwayTeamId] = useState<string>('')
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [court, setCourt] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState<AddedGame[]>([])

  const teamName = (id: string) => teams.find((t) => t.id === id)?.name ?? 'TBD'

  function validate(): string | null {
    if (!date) return 'Date is required.'
    if (!time) return 'Time is required.'
    if (homeTeamId && homeTeamId === awayTeamId) return 'Home and away teams must be different.'
    return null
  }

  function handleSubmit(e: React.FormEvent, andDone = false) {
    e.preventDefault()
    const err = validate()
    if (err) { setError(err); return }
    setError(null)

    const scheduledAt = new Date(`${date}T${time}:00`).toISOString()

    startTransition(async () => {
      const res = await fetch(`/api/leagues/${leagueId}/games`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          homeTeamId: homeTeamId || null,
          awayTeamId: awayTeamId || null,
          scheduledAt,
          court: court || null,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Something went wrong.'); return }

      const home = homeTeamId ? teamName(homeTeamId) : 'TBD'
      const away = awayTeamId ? teamName(awayTeamId) : 'TBD'
      const label = `${home} vs ${away} — ${new Date(scheduledAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`

      setAdded((prev) => [...prev, { id: data.id, label }])

      // Keep date/time/court for next game; clear matchup
      setHomeTeamId('')
      setAwayTeamId('')

      if (andDone) {
        router.push(`/dashboard/leagues/${leagueId}/games`)
      }
    })
  }

  return (
    <div className="max-w-lg space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/leagues/${leagueId}`}
          className="text-text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="font-display text-3xl text-text leading-none">SCHEDULE GAMES</h1>
          <p className="text-text-muted text-sm mt-0.5">
            Date and court carry over between games — just swap the matchup.
          </p>
        </div>
      </div>

      {/* No teams warning */}
      {teams.length < 2 && (
        <div className="bg-warning/10 border border-warning/20 rounded-xl px-4 py-3 text-sm text-warning">
          You need at least 2 teams to schedule a game.{' '}
          <Link
            href={`/dashboard/leagues/${leagueId}/teams/import`}
            className="underline font-medium"
          >
            Import teams first
          </Link>
          .
        </div>
      )}

      {/* Form */}
      <form onSubmit={(e) => handleSubmit(e, false)} className="card p-5 space-y-4">
        {/* Matchup */}
        <div>
          <label className="label mb-1.5 block">Matchup</label>
          <div className="grid grid-cols-2 gap-3">
            <TeamSelect
              label="Home"
              value={homeTeamId}
              teams={teams}
              exclude={awayTeamId}
              onChange={setHomeTeamId}
            />
            <TeamSelect
              label="Away"
              value={awayTeamId}
              teams={teams}
              exclude={homeTeamId}
              onChange={setAwayTeamId}
            />
          </div>
        </div>

        {/* Date + Time */}
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Date"
            type="date"
            value={date}
            onChange={(e) => { setDate(e.target.value); setError(null) }}
          />
          <Input
            label="Time"
            type="time"
            value={time}
            onChange={(e) => { setTime(e.target.value); setError(null) }}
          />
        </div>

        {/* Court */}
        <Input
          label="Court / location"
          placeholder="Court 1, East Gym, etc. (optional)"
          value={court}
          onChange={(e) => setCourt(e.target.value)}
        />

        {error && <p className="field-error" role="alert">{error}</p>}

        <div className="flex gap-2 pt-1">
          <Button
            type="submit"
            variant="secondary"
            disabled={isPending}
            className="flex-1"
          >
            <Plus className="w-4 h-4" />
            {isPending ? 'Adding…' : 'Add + another'}
          </Button>
          <Button
            type="button"
            disabled={isPending}
            className="flex-1"
            onClick={(e) => handleSubmit(e as unknown as React.FormEvent, true)}
          >
            <Check className="w-4 h-4" />
            {isPending ? 'Adding…' : 'Add + done'}
          </Button>
        </div>
      </form>

      {/* Games added this session */}
      {added.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-text-muted font-medium uppercase tracking-wide">
            Added this session ({added.length})
          </p>
          <div className="space-y-1">
            {added.map((g) => (
              <div
                key={g.id}
                className="flex items-center gap-2 px-3 py-2 bg-surface border border-border rounded-lg text-sm"
              >
                <Calendar className="w-3.5 h-3.5 text-success flex-shrink-0" />
                <span className="text-text">{g.label}</span>
              </div>
            ))}
          </div>
          <Link
            href={`/dashboard/leagues/${leagueId}/games`}
            className="block text-center text-xs text-text-muted hover:text-accent transition-colors mt-2"
          >
            View full schedule →
          </Link>
        </div>
      )}
    </div>
  )
}

/* ─── Team select ─────────────────────────────────────────────────────────── */

function TeamSelect({
  label,
  value,
  teams,
  exclude,
  onChange,
}: {
  label: string
  value: string
  teams: Team[]
  exclude: string
  onChange: (id: string) => void
}) {
  return (
    <div>
      <label className="label mb-1">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn('input w-full', !value && 'text-text-muted')}
      >
        <option value="">TBD</option>
        {teams
          .filter((t) => t.id !== exclude)
          .map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
      </select>
    </div>
  )
}
