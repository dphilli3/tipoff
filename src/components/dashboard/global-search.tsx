'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Search, Trophy, Users, User } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

interface SearchResult {
  type: 'league' | 'team' | 'player'
  id: string
  label: string
  sub?: string
  href: string
}

export function GlobalSearch({ orgId }: { orgId: string }) {
  const router = useRouter()
  const [query, setQuery]         = useState('')
  const [results, setResults]     = useState<SearchResult[]>([])
  const [open, setOpen]           = useState(false)
  const [loading, setLoading]     = useState(false)
  const [activeIdx, setActiveIdx] = useState(-1)
  const inputRef  = useRef<HTMLInputElement>(null)
  const listRef   = useRef<HTMLDivElement>(null)
  const timerRef  = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Cache org's league IDs + slugs so we can build team/player hrefs
  const orgDataRef = useRef<{
    leagues: { id: string; slug: string; name: string }[]
    orgSlug: string
    leagueIds: string[]
    divisionIds: string[]
  } | null>(null)

  // Fetch org context once on mount
  useEffect(() => {
    if (!orgId) return
    const supabase = createClient()
    ;(async () => {
      const { data: orgData } = await supabase
        .from('organizations')
        .select('slug')
        .eq('id', orgId)
        .single()

      const { data: leagueData } = await supabase
        .from('leagues')
        .select('id, slug, name')
        .eq('organization_id', orgId)

      const leagues = (leagueData ?? []) as { id: string; slug: string; name: string }[]
      const leagueIds = leagues.map((l) => l.id)

      let divisionIds: string[] = []
      if (leagueIds.length) {
        const { data: divData } = await supabase
          .from('divisions')
          .select('id')
          .in('league_id', leagueIds)
        divisionIds = (divData ?? []).map((d: { id: string }) => d.id)
      }

      orgDataRef.current = {
        leagues,
        orgSlug: (orgData as { slug: string } | null)?.slug ?? '',
        leagueIds,
        divisionIds,
      }
    })()
  }, [orgId])

  const search = useCallback(async (term: string) => {
    if (!term.trim() || !orgDataRef.current) {
      setResults([])
      setOpen(false)
      return
    }

    const ctx = orgDataRef.current
    setLoading(true)
    const supabase = createClient()
    const like = `%${term}%`

    const [leaguesRes, teamsRes, playersRes] = await Promise.all([
      // Leagues scoped to this org
      supabase
        .from('leagues')
        .select('id, name, slug, league_type')
        .eq('organization_id', orgId)
        .ilike('name', like)
        .limit(4),

      // Teams scoped to this org's divisions
      ctx.divisionIds.length
        ? supabase
            .from('teams')
            .select('id, name, division_id, divisions!inner(league_id)')
            .in('division_id', ctx.divisionIds)
            .ilike('name', like)
            .limit(4)
        : Promise.resolve({ data: [] }),

      // Players scoped to this org via team_members
      ctx.divisionIds.length
        ? supabase
            .from('players')
            .select('id, display_name')
            .ilike('display_name', like)
            .limit(4)
        : Promise.resolve({ data: [] }),
    ])

    const hits: SearchResult[] = []

    // Leagues
    for (const l of (leaguesRes.data ?? []) as { id: string; name: string; slug: string; league_type: string }[]) {
      hits.push({
        type: 'league',
        id: l.id,
        label: l.name,
        sub: l.league_type === 'tournament' ? 'Tournament' : 'Season League',
        href: `/dashboard/leagues/${l.id}`,
      })
    }

    // Teams — find which league they belong to for the public link
    for (const t of (teamsRes.data ?? []) as { id: string; name: string; division_id: string; divisions: { league_id: string } }[]) {
      const leagueId = t.divisions?.league_id
      const league = ctx.leagues.find((l) => l.id === leagueId)
      hits.push({
        type: 'team',
        id: t.id,
        label: t.name,
        sub: league?.name,
        href: league
          ? `/${ctx.orgSlug}/${league.slug}/teams/${t.id}`
          : `/dashboard/leagues/${leagueId ?? ''}`,
      })
    }

    // Players — link to public profile
    for (const p of (playersRes.data ?? []) as { id: string; display_name: string }[]) {
      hits.push({
        type: 'player',
        id: p.id,
        label: p.display_name,
        href: `/players/${p.id}`,
      })
    }

    setResults(hits)
    setOpen(hits.length > 0 || term.trim().length > 0)
    setActiveIdx(-1)
    setLoading(false)
  }, [orgId])

  // Debounce input
  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value
    setQuery(val)
    if (timerRef.current) clearTimeout(timerRef.current)
    if (!val.trim()) { setResults([]); setOpen(false); return }
    timerRef.current = setTimeout(() => search(val), 250)
  }

  // Keyboard nav
  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => Math.max(i - 1, -1))
    } else if (e.key === 'Enter' && activeIdx >= 0 && results[activeIdx]) {
      e.preventDefault()
      router.push(results[activeIdx].href)
      close()
    } else if (e.key === 'Escape') {
      close()
    }
  }

  function close() {
    setOpen(false)
    setQuery('')
    setResults([])
    setActiveIdx(-1)
    inputRef.current?.blur()
  }

  // Close on outside click
  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (
        listRef.current && !listRef.current.contains(e.target as Node) &&
        inputRef.current && !inputRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [])

  const typeIcon = {
    league: <Trophy className="w-3.5 h-3.5 text-accent flex-shrink-0" />,
    team:   <Users  className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />,
    player: <User   className="w-3.5 h-3.5 text-text-muted flex-shrink-0" />,
  }

  return (
    <div className="relative flex-1 max-w-md">
      {/* Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted pointer-events-none" />
        <input
          ref={inputRef}
          type="search"
          placeholder="Search leagues, teams, players…"
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => { if (results.length > 0) setOpen(true) }}
          className="w-full bg-surface-2 border border-border rounded-lg pl-9 pr-4 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
        />
        {loading && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-accent/30 border-t-accent rounded-full animate-spin" />
        )}
      </div>

      {/* Dropdown */}
      {open && (
        <div
          ref={listRef}
          className="absolute top-full mt-1.5 left-0 right-0 z-50 bg-surface-2 border border-border rounded-xl shadow-2xl overflow-hidden"
        >
          {results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-text-muted">
              No results for &ldquo;{query}&rdquo;
            </p>
          ) : (
            <ul>
              {results.map((r, i) => (
                <li key={`${r.type}-${r.id}`}>
                  <Link
                    href={r.href}
                    onClick={close}
                    className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                      i === activeIdx
                        ? 'bg-accent-muted text-accent'
                        : 'text-text hover:bg-surface'
                    }`}
                  >
                    {typeIcon[r.type]}
                    <span className="flex-1 min-w-0">
                      <span className="block truncate font-medium">{r.label}</span>
                      {r.sub && (
                        <span className="block truncate text-xs text-text-muted">{r.sub}</span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
