'use client'

import Link from 'next/link'
import { useState, useMemo } from 'react'
import { ChevronUp, ChevronDown } from 'lucide-react'

export interface StatRow {
  player_id: string
  display_name: string
  games_played: number
  total_points: number
  total_rebounds: number
  total_assists: number
  total_steals: number
}

type SortCol = 'ppg' | 'rpg' | 'apg' | 'spg' | 'gp'
type SortDir = 'asc' | 'desc'

function compute(row: StatRow) {
  const gp = row.games_played
  return {
    ppg: gp > 0 ? row.total_points   / gp : 0,
    rpg: gp > 0 ? row.total_rebounds / gp : 0,
    apg: gp > 0 ? row.total_assists  / gp : 0,
    spg: gp > 0 ? row.total_steals   / gp : 0,
    gp,
  }
}

function fmt(val: number) {
  return val === 0 ? '—' : val.toFixed(1)
}

export function StatsTable({ rows }: { rows: StatRow[] }) {
  const [filter, setFilter]     = useState('')
  const [sortCol, setSortCol]   = useState<SortCol>('ppg')
  const [sortDir, setSortDir]   = useState<SortDir>('desc')

  function handleSort(col: SortCol) {
    if (col === sortCol) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortCol(col)
      setSortDir('desc')
    }
  }

  const sorted = useMemo(() => {
    const term = filter.toLowerCase()
    const filtered = rows.filter((r) =>
      r.display_name.toLowerCase().includes(term)
    )
    return [...filtered].sort((a, b) => {
      const ca = compute(a)
      const cb = compute(b)
      const diff = cb[sortCol] - ca[sortCol]
      return sortDir === 'desc' ? diff : -diff
    })
  }, [rows, filter, sortCol, sortDir])

  return (
    <div className="space-y-3">
      {/* Filter input */}
      <input
        type="search"
        placeholder="Filter by player name…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        className="w-full max-w-xs bg-surface-2 border border-border rounded-lg px-4 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
      />

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-2">
              <th className="text-left px-5 py-3 text-xs text-text-muted font-medium w-8">#</th>
              <th className="text-left px-4 py-3 text-xs text-text-muted font-medium">Player</th>
              <SortTh col="gp"  active={sortCol} dir={sortDir} onSort={handleSort}>GP</SortTh>
              <SortTh col="ppg" active={sortCol} dir={sortDir} onSort={handleSort}>PPG</SortTh>
              <SortTh col="rpg" active={sortCol} dir={sortDir} onSort={handleSort}>RPG</SortTh>
              <SortTh col="apg" active={sortCol} dir={sortDir} onSort={handleSort}>APG</SortTh>
              <SortTh col="spg" active={sortCol} dir={sortDir} onSort={handleSort}>SPG</SortTh>
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-8 text-center text-text-muted text-sm">
                  {filter ? 'No players match that name.' : 'No stats yet.'}
                </td>
              </tr>
            )}
            {sorted.map((row, i) => {
              const c = compute(row)
              return (
                <tr
                  key={row.player_id}
                  className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors"
                >
                  <td className="px-5 py-3 text-text-muted font-mono text-xs">{i + 1}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/players/${row.player_id}`}
                      className="font-medium text-text hover:text-accent transition-colors"
                    >
                      {row.display_name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-center text-text-muted">{row.games_played}</td>
                  <td className={`px-4 py-3 text-center font-display text-lg leading-none ${sortCol === 'ppg' ? 'text-accent' : 'text-text'}`}>
                    {fmt(c.ppg)}
                  </td>
                  <td className={`px-4 py-3 text-center font-mono ${sortCol === 'rpg' ? 'text-accent' : 'text-text'}`}>
                    {fmt(c.rpg)}
                  </td>
                  <td className={`px-4 py-3 text-center font-mono ${sortCol === 'apg' ? 'text-accent' : 'text-text'}`}>
                    {fmt(c.apg)}
                  </td>
                  <td className={`px-4 py-3 text-center font-mono ${sortCol === 'spg' ? 'text-accent' : 'text-text'}`}>
                    {fmt(c.spg)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {sorted.length > 0 && (
        <p className="text-xs text-text-muted">
          {sorted.length} player{sorted.length !== 1 ? 's' : ''}
          {filter ? ` matching "${filter}"` : ''}
          {' · '}Career stats across all leagues
        </p>
      )}
    </div>
  )
}

/* ─── Sort column header ──────────────────────────────────────────────────── */

function SortTh({
  col,
  active,
  dir,
  onSort,
  children,
}: {
  col: SortCol
  active: SortCol
  dir: SortDir
  onSort: (col: SortCol) => void
  children: React.ReactNode
}) {
  const isActive = col === active
  return (
    <th className="px-4 py-3">
      <button
        onClick={() => onSort(col)}
        className={`flex items-center gap-0.5 mx-auto text-xs font-medium transition-colors ${
          isActive ? 'text-accent' : 'text-text-muted hover:text-text'
        }`}
      >
        {children}
        <span className="w-3 flex flex-col items-center">
          {isActive ? (
            dir === 'desc' ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronUp className="w-3 h-3" />
            )
          ) : (
            <ChevronDown className="w-3 h-3 opacity-30" />
          )}
        </span>
      </button>
    </th>
  )
}
