'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { RotateCcw } from 'lucide-react'

/* ─── Types ──────────────────────────────────────────────────────────────── */

interface Player {
  id: string
  display_name: string
  jersey_number: string | null
}

interface Team {
  id: string
  name: string
  short_name: string | null
  players: Player[]
}

interface GameState {
  id: string
  status: string
  home_score: number
  away_score: number
  current_quarter: number
  home_q1: number; home_q2: number; home_q3: number; home_q4: number
  away_q1: number; away_q2: number; away_q3: number; away_q4: number
}

interface Props {
  game: GameState
  homeTeam: Team
  awayTeam: Team
  token: string
}

/* ─── Event config ───────────────────────────────────────────────────────── */

const SCORING_EVENTS = [
  { type: 'made_2',  label: '2 PTS',  color: 'accent' },
  { type: 'made_3',  label: '3 PTS',  color: 'accent' },
  { type: 'made_ft', label: 'FREE THROW', color: 'accent' },
] as const

const STAT_EVENTS = [
  { type: 'rebound_off', label: 'OFF REB', color: 'default' },
  { type: 'rebound_def', label: 'DEF REB', color: 'default' },
  { type: 'assist',      label: 'ASSIST',  color: 'default' },
  { type: 'steal',       label: 'STEAL',   color: 'default' },
  { type: 'block',       label: 'BLOCK',   color: 'default' },
  { type: 'turnover',    label: 'TOV',     color: 'default' },
  { type: 'foul_personal', label: 'FOUL',  color: 'warn' },
] as const

const QUARTER_LABELS: Record<number, string> = {
  1: 'Q1', 2: 'Q2', 3: 'Q3', 4: 'Q4', 5: 'OT',
}

/* ─── Component ──────────────────────────────────────────────────────────── */

export function ScorekeeperUI({ game: initialGame, homeTeam, awayTeam, token }: Props) {
  const [game, setGame] = useState(initialGame)
  const [activeTeamId, setActiveTeamId] = useState(homeTeam.id)
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null)
  const [lastAction, setLastAction] = useState<{ eventId: string; label: string } | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)

  // Subscribe to real-time game score updates
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`scorekeeper-game-${game.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${game.id}` },
        (payload) => {
          const u = payload.new as Partial<GameState>
          setGame((prev) => ({ ...prev, ...u }))
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [game.id])

  const activeTeam = activeTeamId === homeTeam.id ? homeTeam : awayTeam
  const selectedPlayer = activeTeam.players.find((p) => p.id === selectedPlayerId)

  const flash = useCallback((msg: string) => {
    setStatusMsg(msg)
    setTimeout(() => setStatusMsg(null), 2500)
  }, [])

  /* ── Insert event ────────────────────────────────────────────────────── */
  async function insertEvent(eventType: string, label: string) {
    if (!selectedPlayerId) return
    setSubmitting(true)

    const res = await fetch(`/api/games/${game.id}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        event_type: eventType,
        player_id: selectedPlayerId,
        team_id: activeTeamId,
        quarter: game.current_quarter,
      }),
    })

    if (res.ok) {
      const { eventId } = await res.json()
      const playerName = selectedPlayer?.display_name.split(' ').pop() ?? ''
      setLastAction({ eventId, label: `${playerName} — ${label}` })
      setSelectedPlayerId(null)
    } else {
      flash('Failed to record event — try again')
    }
    setSubmitting(false)
  }

  /* ── Undo ─────────────────────────────────────────────────────────────── */
  async function undo() {
    if (!lastAction || submitting) return
    setSubmitting(true)

    const res = await fetch(`/api/games/${game.id}/events`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, eventId: lastAction.eventId }),
    })

    if (res.ok) {
      flash(`Undid: ${lastAction.label}`)
      setLastAction(null)
    } else {
      flash('Could not undo — try again')
    }
    setSubmitting(false)
  }

  /* ── Game control ─────────────────────────────────────────────────────── */
  async function gameAction(action: string) {
    setSubmitting(true)
    const res = await fetch(`/api/games/${game.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, action }),
    })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      flash(data.error ?? 'Action failed')
    } else {
      const updated = await res.json()
      setGame((prev) => ({ ...prev, ...updated }))
    }
    setSubmitting(false)
  }

  /* ── Derived state ───────────────────────────────────────────────────── */
  const isScheduled   = game.status === 'scheduled'
  const isInProgress  = game.status === 'in_progress'
  const isFinal       = game.status === 'final'
  const quarterLabel  = QUARTER_LABELS[game.current_quarter] ?? `Q${game.current_quarter}`

  /* ─────────────────────────────────────────────────────────────────────── */
  return (
    <div className="min-h-dvh bg-bg flex flex-col max-w-lg mx-auto">

      {/* ── Score bar ───────────────────────────────────────────────────── */}
      <div className="sticky top-0 z-10 bg-surface border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          {/* Home */}
          <div className="flex-1 text-left">
            <p className="text-xs text-text-muted truncate">{homeTeam.short_name ?? homeTeam.name}</p>
            <p className="font-display text-4xl text-text leading-none">{game.home_score}</p>
          </div>

          {/* Quarter / status */}
          <div className="text-center px-3">
            {isInProgress && (
              <div className="flex items-center justify-center gap-1 mb-0.5">
                <span className="live-dot" />
                <span className="text-xs text-accent font-medium">LIVE</span>
              </div>
            )}
            <p className={`font-display text-xl leading-none ${isInProgress ? 'text-accent' : 'text-text-muted'}`}>
              {isFinal ? 'FINAL' : isScheduled ? 'PRE' : quarterLabel}
            </p>
          </div>

          {/* Away */}
          <div className="flex-1 text-right">
            <p className="text-xs text-text-muted truncate">{awayTeam.short_name ?? awayTeam.name}</p>
            <p className="font-display text-4xl text-text leading-none">{game.away_score}</p>
          </div>
        </div>
      </div>

      {/* ── Quarter scores (in_progress or final) ────────────────────────── */}
      {(isInProgress || isFinal) && (
        <div className="bg-surface-2 border-b border-border px-4 py-2">
          <div className="grid grid-cols-5 gap-1 text-center text-xs">
            <div />
            {[1,2,3,4].map((q) => (
              <div key={q} className={`text-text-muted font-medium ${game.current_quarter === q && isInProgress ? 'text-accent' : ''}`}>
                Q{q}
              </div>
            ))}
            <div className="text-left text-text-muted font-medium text-xs truncate pr-2">
              {homeTeam.short_name ?? homeTeam.name}
            </div>
            {[game.home_q1, game.home_q2, game.home_q3, game.home_q4].map((s, i) => (
              <div key={i} className="font-mono text-text">{s}</div>
            ))}
            <div className="text-left text-text-muted font-medium text-xs truncate pr-2">
              {awayTeam.short_name ?? awayTeam.name}
            </div>
            {[game.away_q1, game.away_q2, game.away_q3, game.away_q4].map((s, i) => (
              <div key={i} className="font-mono text-text">{s}</div>
            ))}
          </div>
        </div>
      )}

      {/* ── Game final ───────────────────────────────────────────────────── */}
      {isFinal && (
        <div className="flex-1 flex items-center justify-center p-8 text-center space-y-2">
          <div>
            <p className="font-display text-5xl text-text-muted">FINAL</p>
            <p className="text-text-muted text-sm mt-2">This game has been marked final. Good game!</p>
          </div>
        </div>
      )}

      {/* ── Pre-game: start game ─────────────────────────────────────────── */}
      {isScheduled && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center space-y-4">
            <p className="text-text-muted text-sm">Ready to begin?</p>
            <button
              onClick={() => gameAction('start_game')}
              disabled={submitting}
              className="btn btn-primary h-16 px-12 text-xl font-display tracking-wider"
            >
              START GAME
            </button>
          </div>
        </div>
      )}

      {/* ── In-progress scoring UI ───────────────────────────────────────── */}
      {isInProgress && (
        <div className="flex-1 flex flex-col">

          {/* Team tabs */}
          <div className="flex border-b border-border">
            {[homeTeam, awayTeam].map((team) => (
              <button
                key={team.id}
                onClick={() => { setActiveTeamId(team.id); setSelectedPlayerId(null) }}
                className={`flex-1 py-3 text-sm font-semibold transition-colors ${
                  activeTeamId === team.id
                    ? 'text-accent border-b-2 border-accent bg-accent/5'
                    : 'text-text-muted hover:text-text'
                }`}
              >
                {team.short_name ?? team.name}
              </button>
            ))}
          </div>

          {/* Player grid */}
          <div className="p-3">
            {activeTeam.players.length === 0 ? (
              <p className="text-center text-text-muted text-sm py-4">
                No players on roster. Import a CSV from the dashboard.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {activeTeam.players.map((player) => {
                  const isSelected = selectedPlayerId === player.id
                  return (
                    <button
                      key={player.id}
                      onClick={() => setSelectedPlayerId(isSelected ? null : player.id)}
                      className={`rounded-xl px-2 py-3 text-left transition-all active:scale-95 border ${
                        isSelected
                          ? 'bg-accent/10 border-accent text-accent'
                          : 'bg-surface-2 border-border text-text hover:border-border/60'
                      }`}
                    >
                      <div className={`font-mono text-lg font-bold leading-none ${isSelected ? 'text-accent' : 'text-text-muted'}`}>
                        #{player.jersey_number ?? '—'}
                      </div>
                      <div className="text-xs mt-1 leading-tight truncate">
                        {player.display_name.split(' ').pop()}
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Selected player + action buttons */}
          <div className={`mx-3 mb-3 rounded-xl border transition-all ${
            selectedPlayerId ? 'border-accent/30 bg-accent/5' : 'border-border bg-surface-2 opacity-60'
          }`}>
            <div className="px-4 py-2 border-b border-border/50">
              <p className="text-xs text-text-muted">
                {selectedPlayer
                  ? `#${selectedPlayer.jersey_number ?? '—'} ${selectedPlayer.display_name}`
                  : 'Select a player above'}
              </p>
            </div>

            {/* Scoring */}
            <div className="p-3 space-y-2">
              <div className="grid grid-cols-3 gap-2">
                {SCORING_EVENTS.map((e) => (
                  <button
                    key={e.type}
                    onClick={() => insertEvent(e.type, e.label)}
                    disabled={!selectedPlayerId || submitting}
                    className="h-14 rounded-xl bg-accent/10 border border-accent/20 text-accent font-display text-lg tracking-wide hover:bg-accent/20 active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    {e.label}
                  </button>
                ))}
              </div>

              {/* Stats */}
              <div className="grid grid-cols-4 gap-2">
                {STAT_EVENTS.map((e) => (
                  <button
                    key={e.type}
                    onClick={() => insertEvent(e.type, e.label)}
                    disabled={!selectedPlayerId || submitting}
                    className={`h-12 rounded-xl text-xs font-semibold active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed border ${
                      e.color === 'warn'
                        ? 'bg-yellow-500/10 border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/20'
                        : 'bg-surface border-border text-text hover:bg-surface-2'
                    }`}
                  >
                    {e.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quarter control + undo */}
          <div className="mx-3 mb-4 flex gap-2">
            {/* Undo */}
            <button
              onClick={undo}
              disabled={!lastAction || submitting}
              className="flex items-center gap-2 px-4 py-3 rounded-xl bg-surface-2 border border-border text-text-muted hover:text-text hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed transition-all text-sm"
            >
              <RotateCcw className="w-4 h-4 flex-shrink-0" />
              <span className="truncate max-w-[120px]">
                {lastAction ? lastAction.label : 'Undo'}
              </span>
            </button>

            {/* Quarter / end game */}
            <div className="flex-1 flex flex-col gap-2">
              <button
                onClick={() => gameAction('next_quarter')}
                disabled={submitting || game.current_quarter >= 5}
                className="flex-1 rounded-xl bg-surface-2 border border-border text-text text-sm font-semibold hover:bg-surface disabled:opacity-30 disabled:cursor-not-allowed transition-all py-2"
              >
                {game.current_quarter < 4
                  ? `End ${quarterLabel} →`
                  : game.current_quarter === 4
                  ? 'End Q4 → OT'
                  : 'End OT'}
              </button>
              <button
                onClick={() => {
                  if (confirm('Mark this game as final?')) gameAction('end_game')
                }}
                disabled={submitting}
                className="flex-1 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-semibold hover:bg-red-500/20 disabled:opacity-30 transition-all py-2"
              >
                End Game (Final)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Status flash ─────────────────────────────────────────────────── */}
      {statusMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-surface border border-border rounded-full px-5 py-2.5 text-sm text-text shadow-xl z-50">
          {statusMsg}
        </div>
      )}
    </div>
  )
}
