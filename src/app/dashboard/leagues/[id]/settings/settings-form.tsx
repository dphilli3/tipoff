'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ExternalLink } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import type { League } from '@/types/database'

export function LeagueSettingsForm({
  league,
  leagueId,
  orgSlug,
}: {
  league: League
  leagueId: string
  orgSlug: string
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [name, setName] = useState(league.name)
  const [seasonStart, setSeasonStart] = useState(league.season_start?.slice(0, 10) ?? '')
  const [seasonEnd, setSeasonEnd] = useState(league.season_end?.slice(0, 10) ?? '')
  const [isPublic, setIsPublic] = useState(league.is_public)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const isTournament = league.league_type === 'tournament'
  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://gettipoff.vercel.app'}/${orgSlug}/${league.slug}`

  function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) { setError('Name is required.'); return }
    setError(null)
    setSaved(false)

    startTransition(async () => {
      const res = await fetch(`/api/leagues/${leagueId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          seasonStart: seasonStart || null,
          seasonEnd: seasonEnd || null,
          isPublic,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Save failed.'); return }
      setSaved(true)
      router.refresh()
    })
  }

  return (
    <div className="space-y-6">
      {/* General */}
      <form onSubmit={handleSave} className="card p-5 space-y-5">
        <h2 className="font-semibold text-text">General</h2>

        <Input
          label={isTournament ? 'Tournament name' : 'League name'}
          value={name}
          onChange={(e) => { setName(e.target.value); setSaved(false) }}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label={isTournament ? 'Event date' : 'Season start'}
            type="date"
            value={seasonStart}
            onChange={(e) => { setSeasonStart(e.target.value); setSaved(false) }}
          />
          <Input
            label={isTournament ? 'End date' : 'Season end'}
            type="date"
            value={seasonEnd}
            onChange={(e) => { setSeasonEnd(e.target.value); setSaved(false) }}
          />
        </div>

        {/* Visibility toggle */}
        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-sm font-medium text-text">Public page</p>
            <p className="text-xs text-text-muted mt-0.5">
              Anyone with the link can view the schedule, scores, and standings
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isPublic}
            onClick={() => { setIsPublic(!isPublic); setSaved(false) }}
            className={`relative w-10 h-6 rounded-full transition-colors flex-shrink-0 ${
              isPublic ? 'bg-accent' : 'bg-surface-2 border border-border'
            }`}
          >
            <span
              className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-all ${
                isPublic ? 'left-5' : 'left-1'
              }`}
            />
          </button>
        </div>

        {error && <p className="field-error" role="alert">{error}</p>}

        <Button type="submit" fullWidth loading={isPending}>
          {saved && !isPending ? (
            <><Check className="w-4 h-4" /> Saved</>
          ) : 'Save changes'}
        </Button>
      </form>

      {/* Public URL */}
      <div className="card p-5 space-y-3">
        <h2 className="font-semibold text-text">Public page</h2>
        <div className="flex items-center gap-2 bg-bg rounded-lg px-3 py-2 border border-border">
          <p className="text-xs text-text-muted font-mono flex-1 truncate">{publicUrl}</p>
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-text-muted hover:text-accent transition-colors flex-shrink-0"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
        <p className="text-xs text-text-muted">
          Share this link with players, parents, and fans — it's always live.
        </p>
      </div>

      {/* Read-only info */}
      <div className="card p-5 space-y-3">
        <h2 className="font-semibold text-text">Format</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          {[
            { label: 'Type', value: isTournament ? 'Tournament' : 'Season League' },
            {
              label: 'Format',
              value: {
                round_robin: 'Round Robin',
                single_elim: 'Single Elimination',
                double_elim: 'Double Elimination',
                pool_play: 'Pool Play',
                pool_to_bracket: 'Pool + Bracket',
              }[league.format] ?? league.format,
            },
            { label: 'Periods', value: league.quarter_count === 4 ? '4 Quarters' : '2 Halves' },
            { label: 'Period length', value: `${league.game_length_minutes} min` },
            {
              label: 'Stats',
              value: { lite: 'Lite', standard: 'Standard', full: 'Full' }[league.stat_detail],
            },
          ].map((item) => (
            <div key={item.label}>
              <p className="text-text-muted text-xs">{item.label}</p>
              <p className="text-text mt-0.5">{item.value}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-text-muted">
          Format settings can&apos;t be changed after creation. Contact support if you need to adjust these.
        </p>
      </div>
    </div>
  )
}
