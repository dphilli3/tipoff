'use client'

import { useState, useTransition } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Plus, Check } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

interface AddedTeam {
  id: string
  name: string
}

export default function NewTeamPage() {
  const { id: leagueId } = useParams<{ id: string }>()
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [added, setAdded] = useState<AddedTeam[]>([])

  function handleSubmit(e: React.FormEvent, andDone = false) {
    e.preventDefault()
    if (!name.trim()) { setError('Team name is required.'); return }
    setError(null)

    startTransition(async () => {
      const res = await fetch(`/api/leagues/${leagueId}/teams`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), shortName: shortName.trim() || undefined }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error ?? 'Something went wrong.'); return }

      setAdded((prev) => [...prev, data as AddedTeam])
      setName('')
      setShortName('')

      if (andDone) {
        router.push(`/dashboard/leagues/${leagueId}`)
      }
    })
  }

  return (
    <div className="max-w-md space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/leagues/${leagueId}`}
          className="text-text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="font-display text-3xl text-text leading-none">ADD TEAM</h1>
          <p className="text-text-muted text-sm mt-0.5">
            Add one team at a time, or{' '}
            <Link
              href={`/dashboard/leagues/${leagueId}/teams/import`}
              className="text-accent hover:underline"
            >
              import via CSV
            </Link>{' '}
            for bulk adds.
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={(e) => handleSubmit(e, false)} className="card p-5 space-y-4">
        <Input
          label="Team name"
          placeholder="Chosen Few"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(null) }}
          autoFocus
        />
        <Input
          label="Short name / abbreviation"
          placeholder="CF (optional)"
          value={shortName}
          onChange={(e) => setShortName(e.target.value)}
          hint="Used in compact views like standings and bracket."
        />

        {error && (
          <p className="field-error" role="alert">{error}</p>
        )}

        <div className="flex gap-2 pt-1">
          <Button
            type="submit"
            variant="secondary"
            disabled={isPending || !name.trim()}
            className="flex-1"
          >
            <Plus className="w-4 h-4" />
            {isPending ? 'Adding…' : 'Add + another'}
          </Button>
          <Button
            type="button"
            disabled={isPending || !name.trim()}
            className="flex-1"
            onClick={(e) => handleSubmit(e as unknown as React.FormEvent, true)}
          >
            <Check className="w-4 h-4" />
            {isPending ? 'Adding…' : 'Add + done'}
          </Button>
        </div>
      </form>

      {/* Running list of teams added this session */}
      {added.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-text-muted font-medium uppercase tracking-wide">
            Added this session ({added.length})
          </p>
          <div className="space-y-1">
            {added.map((t) => (
              <div
                key={t.id}
                className="flex items-center gap-2 px-3 py-2 bg-surface border border-border rounded-lg text-sm"
              >
                <Check className="w-3.5 h-3.5 text-success flex-shrink-0" />
                <span className="text-text">{t.name}</span>
              </div>
            ))}
          </div>
          <Link
            href={`/dashboard/leagues/${leagueId}`}
            className="block text-center text-xs text-text-muted hover:text-accent transition-colors mt-2"
          >
            Back to league →
          </Link>
        </div>
      )}
    </div>
  )
}
