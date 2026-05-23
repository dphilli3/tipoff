'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Check, Trophy, Calendar } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils/cn'
import { createLeague } from './actions'
import type { LeagueType, LeagueFormat, StatDetail } from '@/types/database'

/* ─── Types ──────────────────────────────────────────────────────────────── */

interface WizardState {
  leagueType: LeagueType | null
  // Step 2
  orgName: string
  name: string
  seasonStart: string
  seasonEnd: string
  format: LeagueFormat
  // Step 3
  quarterCount: 2 | 4
  gameLengthMinutes: number
  statDetail: StatDetail
}

const DEFAULTS: WizardState = {
  leagueType: null,
  orgName: '',
  name: '',
  seasonStart: '',
  seasonEnd: '',
  format: 'round_robin',
  quarterCount: 4,
  gameLengthMinutes: 10,
  statDetail: 'standard',
}

/* ─── Component ──────────────────────────────────────────────────────────── */

export function CreateWizard({ hasOrg }: { hasOrg: boolean }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [form, setForm] = useState<WizardState>(DEFAULTS)
  const [error, setError] = useState<string | null>(null)

  function update<K extends keyof WizardState>(key: K, value: WizardState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    setError(null)
  }

  /* ── Step navigation ─────────────────────────────────────────────────── */

  function handleTypeSelect(type: LeagueType) {
    update('leagueType', type)
    update('format', type === 'season' ? 'round_robin' : 'single_elim')
    setStep(2)
  }

  function validateStep2(): string | null {
    if (!form.name.trim()) return 'Event name is required.'
    if (!hasOrg && !form.orgName.trim()) return 'Organization name is required.'
    return null
  }

  function handleNext() {
    if (step === 2) {
      const err = validateStep2()
      if (err) { setError(err); return }
    }
    setStep((s) => Math.min(s + 1, 3) as 1 | 2 | 3)
    setError(null)
  }

  function handleBack() {
    setStep((s) => Math.max(s - 1, 1) as 1 | 2 | 3)
    setError(null)
  }

  /* ── Submit ──────────────────────────────────────────────────────────── */

  function handleSubmit() {
    setError(null)
    startTransition(async () => {
      const result = await createLeague({
        name: form.name,
        orgName: hasOrg ? undefined : form.orgName,
        leagueType: form.leagueType!,
        format: form.format,
        seasonStart: form.seasonStart || null,
        seasonEnd: form.seasonEnd || null,
        quarterCount: form.quarterCount,
        gameLengthMinutes: form.gameLengthMinutes,
        statDetail: form.statDetail,
      })

      if (!result.ok) {
        setError(result.error)
        return
      }

      router.push(`/dashboard/leagues/${result.leagueId}`)
    })
  }

  /* ── Render ──────────────────────────────────────────────────────────── */

  return (
    <div className="min-h-dvh bg-bg flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg">
        {/* Step 1: Type picker */}
        {step === 1 && <StepType onSelect={handleTypeSelect} />}

        {/* Step 2: Details */}
        {step === 2 && (
          <StepDetails
            form={form}
            hasOrg={hasOrg}
            error={error}
            update={update}
            onBack={handleBack}
            onNext={handleNext}
          />
        )}

        {/* Step 3: Settings */}
        {step === 3 && (
          <StepSettings
            form={form}
            error={error}
            isPending={isPending}
            update={update}
            onBack={handleBack}
            onSubmit={handleSubmit}
          />
        )}
      </div>
    </div>
  )
}

/* ─── Step 1: Type ───────────────────────────────────────────────────────── */

function StepType({ onSelect }: { onSelect: (t: LeagueType) => void }) {
  return (
    <div className="space-y-8 text-center">
      <div>
        <p className="section-eyebrow mb-2">New Event</p>
        <h1 className="font-display text-5xl text-text">WHAT ARE YOU RUNNING?</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <TypeCard
          icon={<Trophy className="w-8 h-8 text-gold" />}
          label="Season League"
          description="Regular season with standings, playoffs, and ongoing schedule"
          onClick={() => onSelect('season')}
        />
        <TypeCard
          icon={<Calendar className="w-8 h-8 text-accent" />}
          label="Tournament"
          description="Single event — bracket format, pool play, or both"
          onClick={() => onSelect('tournament')}
        />
      </div>
    </div>
  )
}

function TypeCard({
  icon,
  label,
  description,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  description: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className="card card-hover text-left p-6 space-y-3 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
    >
      <div>{icon}</div>
      <div>
        <p className="font-semibold text-text text-base">{label}</p>
        <p className="text-xs text-text-muted mt-1 leading-relaxed">{description}</p>
      </div>
      <div className="flex items-center gap-1 text-xs text-accent font-medium">
        Select <ArrowRight className="w-3 h-3" />
      </div>
    </button>
  )
}

/* ─── Step 2: Details ────────────────────────────────────────────────────── */

function StepDetails({
  form,
  hasOrg,
  error,
  update,
  onBack,
  onNext,
}: {
  form: WizardState
  hasOrg: boolean
  error: string | null
  update: <K extends keyof WizardState>(key: K, value: WizardState[K]) => void
  onBack: () => void
  onNext: () => void
}) {
  const isTournament = form.leagueType === 'tournament'

  return (
    <div className="space-y-6">
      <StepHeader
        step={2}
        total={3}
        title={isTournament ? 'TOURNAMENT DETAILS' : 'LEAGUE DETAILS'}
        onBack={onBack}
      />

      <div className="card p-6 space-y-5">
        {/* Org name — only for first-time users */}
        {!hasOrg && (
          <Input
            label="Organization name"
            placeholder="South Side Hoops, Chicago AAU, etc."
            value={form.orgName}
            onChange={(e) => update('orgName', e.target.value)}
            hint="This is your group or club — you can run multiple events under one org."
          />
        )}

        <Input
          label={isTournament ? 'Tournament name' : 'League name'}
          placeholder={isTournament ? 'Summer Shootout 2026' : 'Men\'s Spring League 2026'}
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label={isTournament ? 'Event date' : 'Season start'}
            type="date"
            value={form.seasonStart}
            onChange={(e) => update('seasonStart', e.target.value)}
          />
          <Input
            label={isTournament ? 'End date' : 'Season end'}
            type="date"
            value={form.seasonEnd}
            onChange={(e) => update('seasonEnd', e.target.value)}
          />
        </div>

        {/* Format — only for tournaments */}
        {isTournament && (
          <div>
            <label className="label">Format</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1.5">
              {(
                [
                  { value: 'single_elim', label: 'Single Elim', desc: 'Lose and you\'re out' },
                  { value: 'double_elim', label: 'Double Elim', desc: 'Two losses to go home' },
                  { value: 'pool_to_bracket', label: 'Pool + Bracket', desc: 'Group play, then bracket' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('format', opt.value)}
                  className={cn(
                    'text-left px-3 py-2.5 rounded-lg border text-xs transition-all',
                    form.format === opt.value
                      ? 'border-accent bg-accent/10 text-text'
                      : 'border-border bg-surface-2 text-text-muted hover:border-border-2'
                  )}
                >
                  <p className="font-semibold text-sm">{opt.label}</p>
                  <p className="mt-0.5 leading-snug">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <Button fullWidth onClick={onNext}>
        Next
        <ArrowRight className="w-4 h-4" />
      </Button>
    </div>
  )
}

/* ─── Step 3: Settings ───────────────────────────────────────────────────── */

function StepSettings({
  form,
  error,
  isPending,
  update,
  onBack,
  onSubmit,
}: {
  form: WizardState
  error: string | null
  isPending: boolean
  update: <K extends keyof WizardState>(key: K, value: WizardState[K]) => void
  onBack: () => void
  onSubmit: () => void
}) {
  return (
    <div className="space-y-6">
      <StepHeader step={3} total={3} title="GAME SETTINGS" onBack={onBack} />

      <div className="card p-6 space-y-6">
        {/* Period structure */}
        <div>
          <label className="label">Period structure</label>
          <div className="grid grid-cols-2 gap-2 mt-1.5">
            {(
              [
                { value: 4, label: '4 Quarters' },
                { value: 2, label: '2 Halves' },
              ] as const
            ).map((opt) => (
              <ToggleButton
                key={opt.value}
                label={opt.label}
                selected={form.quarterCount === opt.value}
                onClick={() => update('quarterCount', opt.value)}
              />
            ))}
          </div>
        </div>

        {/* Period length */}
        <div>
          <label className="label">
            Minutes per {form.quarterCount === 4 ? 'quarter' : 'half'}
          </label>
          <div className="grid grid-cols-4 gap-2 mt-1.5">
            {(form.quarterCount === 4
              ? [8, 10, 12, 15]
              : [15, 18, 20, 25]
            ).map((min) => (
              <ToggleButton
                key={min}
                label={`${min}`}
                selected={form.gameLengthMinutes === min}
                onClick={() => update('gameLengthMinutes', min)}
              />
            ))}
          </div>
        </div>

        {/* Stat tracking */}
        <div>
          <label className="label">Stat tracking</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-1.5">
            {(
              [
                { value: 'lite', label: 'Lite', desc: 'Points only — fastest entry' },
                { value: 'standard', label: 'Standard', desc: 'Pts + Reb + Ast + basic' },
                { value: 'full', label: 'Full', desc: 'Every stat, every play' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => update('statDetail', opt.value)}
                className={cn(
                  'text-left px-3 py-2.5 rounded-lg border text-xs transition-all',
                  form.statDetail === opt.value
                    ? 'border-accent bg-accent/10 text-text'
                    : 'border-border bg-surface-2 text-text-muted hover:border-border-2'
                )}
              >
                <p className="font-semibold text-sm">{opt.label}</p>
                <p className="mt-0.5 leading-snug">{opt.desc}</p>
              </button>
            ))}
          </div>
          <p className="text-xs text-text-muted mt-2">
            Standard is the right call for most leagues. You can change this later.
          </p>
        </div>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}
      </div>

      {/* Summary */}
      <div className="bg-surface border border-border rounded-xl px-4 py-3 text-xs text-text-muted space-y-1">
        <p className="font-semibold text-text text-sm mb-1.5">
          {form.name || 'Your event'} — ready to create
        </p>
        <p>
          {form.leagueType === 'tournament' ? 'Tournament' : 'Season league'} ·{' '}
          {form.format === 'round_robin'
            ? 'Round robin'
            : form.format === 'single_elim'
            ? 'Single elimination'
            : form.format === 'double_elim'
            ? 'Double elimination'
            : 'Pool play + bracket'}
        </p>
        <p>
          {form.quarterCount === 4 ? '4 quarters' : '2 halves'} · {form.gameLengthMinutes} min
          each
        </p>
        <p>Stats: {form.statDetail}</p>
      </div>

      <Button fullWidth onClick={onSubmit} loading={isPending} disabled={isPending}>
        {isPending ? 'Creating…' : 'Create event'}
        {!isPending && <Check className="w-4 h-4" />}
      </Button>
    </div>
  )
}

/* ─── Shared ─────────────────────────────────────────────────────────────── */

function StepHeader({
  step,
  total,
  title,
  onBack,
}: {
  step: number
  total: number
  title: string
  onBack: () => void
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="text-text-muted hover:text-text transition-colors p-1 -ml-1"
          aria-label="Go back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div className="flex gap-1.5">
          {Array.from({ length: total }).map((_, i) => (
            <div
              key={i}
              className={cn(
                'h-1 rounded-full transition-all',
                i < step ? 'bg-accent' : 'bg-surface-2',
                i === step - 1 ? 'w-6' : 'w-3'
              )}
            />
          ))}
        </div>
      </div>
      <h1 className="font-display text-4xl text-text">{title}</h1>
    </div>
  )
}

function ToggleButton({
  label,
  selected,
  onClick,
}: {
  label: string
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'px-3 py-2 rounded-lg border text-sm font-medium transition-all text-center',
        selected
          ? 'border-accent bg-accent/10 text-text'
          : 'border-border bg-surface-2 text-text-muted hover:border-border-2'
      )}
    >
      {label}
    </button>
  )
}
