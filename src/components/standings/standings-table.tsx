'use client'

import Link from 'next/link'
import { useState, useMemo } from 'react'
import { ChevronUp, ChevronDown } from 'lucide-react'

export interface StandingsTeam {
  id: string
  name: string
  wins: number
  losses: number
  draws: number
  points_for: number
  points_against: number
  /** href for the team name link — optional */
  href?: string
}

type SortCol = 'wins' | 'losses' | 'pct' | 'gb' | 'pf' | 'pa' | 'diff'
type SortDir = 'asc' | 'desc'

function winPct(wins: number, losses: number): number {
  const total = wins + losses
  return total === 0 ? 0 : wins / total
}

function fmtPct(wins: number, losses: number): string {
  const total = wins + losses
  if (total === 0) return '.000'
  return (wins / total).toFixed(3).replace('0.', '.')
}

function gamesBack(leaderW: number, leaderL: number, teamW: number, teamL: number): string {
  if (leaderW === teamW && leaderL === teamL) return '—'
  const gb = ((leaderW - teamW) + (teamL - leaderL)) / 2
  return gb % 1 === 0 ? gb.toString() : gb.toFixed(1)
}

/** Default sort: wins DESC → losses ASC → point diff DESC */
function defaultSort(teams: StandingsTeam[]): StandingsTeam[] {
  return [...teams].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins
    if (a.losses !== b.losses) return a.losses - b.losses
    const diffA = a.points_for - a.points_against
    const diffB = b.points_for - b.points_against
    return diffB - diffA
  })
}

export function StandingsTable({ teams }: { teams: StandingsTeam[] }) {
  const [sortCol, setSortCol] = useState<SortCol | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  function handleSort(col: SortCol) {
    if (col === sortCol) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortCol(col)
      // Losses and GB: lower is better, so default to asc
      setSortDir(col === 'losses' || col === 'gb' ? 'asc' : 'desc')
    }
  }

  const sorted = useMemo(() => {
    if (!sortCol) return defaultSort(teams)

    // Use first team in default sort as GB reference
    const defaultSorted = defaultSort(teams)
    const leader = defaultSorted[0]

    return [...teams].sort((a, b) => {
      let diff = 0
      switch (sortCol) {
        case 'wins':   diff = b.wins - a.wins; break
        case 'losses': diff = a.losses - b.losses; break
        case 'pct':    diff = winPct(b.wins, b.losses) - winPct(a.wins, a.losses); break
        case 'gb': {
          const gbA = ((leader.wins - a.wins) + (a.losses - leader.losses)) / 2
          const gbB = ((leader.wins - b.wins) + (b.losses - leader.losses)) / 2
          diff = gbA - gbB
          break
        }
        case 'pf':   diff = b.points_for - a.points_for; break
        case 'pa':   diff = a.points_against - b.points_against; break
        case 'diff': diff = (b.points_for - b.points_against) - (a.points_for - a.points_against); break
      }
      return sortDir === 'desc' ? diff : -diff
    })
  }, [teams, sortCol, sortDir])

  // GB reference is always the current #1 in default sort
  const leader = defaultSort(teams)[0]

  return (
    <div className="bg-surface border border-border rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-surface-2">
            <th className="text-left px-4 py-2.5 text-xs text-text-muted font-medium w-8">#</th>
            <th className="text-left px-2 py-2.5 text-xs text-text-muted font-medium">Team</th>
            <SortTh col="wins"   active={sortCol} dir={sortDir} onSort={handleSort}>W</SortTh>
            <SortTh col="losses" active={sortCol} dir={sortDir} onSort={handleSort}>L</SortTh>
            <SortTh col="pct"    active={sortCol} dir={sortDir} onSort={handleSort} className="hidden sm:table-cell">PCT</SortTh>
            <SortTh col="gb"     active={sortCol} dir={sortDir} onSort={handleSort} className="hidden sm:table-cell">GB</SortTh>
            <SortTh col="pf"     active={sortCol} dir={sortDir} onSort={handleSort} className="hidden md:table-cell">PF</SortTh>
            <SortTh col="pa"     active={sortCol} dir={sortDir} onSort={handleSort} className="hidden md:table-cell">PA</SortTh>
            <SortTh col="diff"   active={sortCol} dir={sortDir} onSort={handleSort} className="hidden md:table-cell">DIFF</SortTh>
          </tr>
        </thead>
        <tbody>
          {sorted.map((team, i) => (
            <tr
              key={team.id}
              className="border-b border-border last:border-0 hover:bg-surface-2 transition-colors"
            >
              <td className="px-4 py-3 text-xs text-text-muted font-mono">{i + 1}</td>
              <td className="px-2 py-3">
                {team.href ? (
                  <Link
                    href={team.href}
                    className="font-semibold text-text hover:text-accent transition-colors"
                  >
                    {team.name}
                  </Link>
                ) : (
                  <span className="font-semibold text-text">{team.name}</span>
                )}
              </td>
              <td className={`px-3 py-3 text-center font-display text-xl leading-none ${sortCol === 'wins' ? 'text-accent' : 'text-text'}`}>
                {team.wins}
              </td>
              <td className={`px-3 py-3 text-center font-display text-xl leading-none ${sortCol === 'losses' ? 'text-accent' : 'text-text-secondary'}`}>
                {team.losses}
              </td>
              <td className={`px-3 py-3 text-center text-xs font-mono hidden sm:table-cell ${sortCol === 'pct' ? 'text-accent' : 'text-text-secondary'}`}>
                {fmtPct(team.wins, team.losses)}
              </td>
              <td className={`px-3 py-3 text-center text-xs font-mono hidden sm:table-cell ${sortCol === 'gb' ? 'text-accent' : 'text-text-muted'}`}>
                {leader ? gamesBack(leader.wins, leader.losses, team.wins, team.losses) : '—'}
              </td>
              <td className={`px-3 py-3 text-center text-xs font-mono hidden md:table-cell ${sortCol === 'pf' ? 'text-accent' : 'text-text-muted'}`}>
                {team.points_for}
              </td>
              <td className={`px-3 py-3 text-center text-xs font-mono hidden md:table-cell ${sortCol === 'pa' ? 'text-accent' : 'text-text-muted'}`}>
                {team.points_against}
              </td>
              <td className={`px-3 py-3 text-center text-xs font-mono hidden md:table-cell ${sortCol === 'diff' ? 'text-accent' : 'text-text-muted'}`}>
                {team.points_for - team.points_against > 0
                  ? `+${team.points_for - team.points_against}`
                  : team.points_for - team.points_against}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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
  className = '',
}: {
  col: SortCol
  active: SortCol | null
  dir: SortDir
  onSort: (col: SortCol) => void
  children: React.ReactNode
  className?: string
}) {
  const isActive = col === active
  return (
    <th className={`px-3 py-2.5 ${className}`}>
      <button
        onClick={() => onSort(col)}
        className={`flex items-center gap-0.5 mx-auto text-xs font-medium transition-colors ${
          isActive ? 'text-accent' : 'text-text-muted hover:text-text'
        }`}
      >
        {children}
        <span className="w-3">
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
