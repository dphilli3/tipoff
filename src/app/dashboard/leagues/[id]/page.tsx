import { notFound } from 'next/navigation'
import Link from 'next/link'
import {
  Users,
  Calendar,
  Upload,
  ExternalLink,
  Settings,
  Plus,
  ChevronRight,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { Badge } from '@/components/ui/badge'
import { StandingsTable } from '@/components/standings/standings-table'
import type { League, Organization } from '@/types/database'
import { CopyButton } from './copy-button'

interface TeamRow {
  id: string
  name: string
  division_id: string
  wins: number
  losses: number
  draws: number
  points_for: number
  points_against: number
}

interface DivisionRow {
  id: string
  name: string
}

interface Props {
  params: Promise<{ id: string }>
}

export default async function LeaguePage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  /* ── Fetch league + org ───────────────────────────────────────────────── */
  const { data: leagueData } = await supabase
    .from('leagues')
    .select(`*, organizations(id, slug, name)`)
    .eq('id', id)
    .single()

  if (!leagueData) notFound()

  const league = leagueData as League & {
    organizations: Pick<Organization, 'id' | 'slug' | 'name'>
  }
  const org = league.organizations

  /* ── Counts + standings data ──────────────────────────────────────────── */
  const [divisionsRes, { count: gameCount }] = await Promise.all([
    supabase.from('divisions').select('id, name').eq('league_id', id).order('name'),
    supabase
      .from('games')
      .select('*', { count: 'exact', head: true })
      .eq('league_id', id),
  ])

  const divisions = (divisionsRes.data ?? []) as DivisionRow[]
  const divisionIds = divisions.map((d) => d.id)

  // Fetch teams with W/L records for standings (and count)
  const { data: teamsData, count: teamCount } = await supabase
    .from('teams')
    .select('id, name, division_id, wins, losses, draws, points_for, points_against', {
      count: 'exact',
    })
    .in('division_id', divisionIds.length ? divisionIds : ['__none__'])

  const teams = (teamsData ?? []) as TeamRow[]

  // Group teams by division for the standings section
  const teamsByDivision = divisions.reduce<Record<string, TeamRow[]>>((acc, div) => {
    acc[div.id] = teams.filter((t) => t.division_id === div.id)
    return acc
  }, {})

  const isTournament = league.league_type === 'tournament'
  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://gettipoff.vercel.app'}/${org.slug}/${league.slug}`

  const formatLabel: Record<string, string> = {
    round_robin: 'Round Robin',
    single_elim: 'Single Elimination',
    double_elim: 'Double Elimination',
    pool_play: 'Pool Play',
    pool_to_bracket: 'Pool + Bracket',
  }

  return (
    <div className="space-y-8 max-w-4xl">
      {/* ── Header ────────────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="section-eyebrow">{org.name}</span>
          </div>
          <h1 className="font-display text-4xl text-text leading-none">{league.name}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Badge variant={isTournament ? 'accent' : 'muted'}>
              {isTournament ? 'Tournament' : 'Season League'}
            </Badge>
            <span className="text-text-muted text-xs">
              {formatLabel[league.format] ?? league.format}
            </span>
            {league.season_start && (
              <span className="text-text-muted text-xs">
                ·{' '}
                {new Date(league.season_start).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })}
                {league.season_end &&
                  ` – ${new Date(league.season_end).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
              </span>
            )}
          </div>
        </div>

        <Link
          href={`/dashboard/leagues/${id}/settings`}
          className="btn btn-secondary btn-sm flex-shrink-0"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
      </div>

      {/* ── Public URL ────────────────────────────────────────────────────── */}
      <div className="bg-surface border border-border rounded-xl px-4 py-3 flex items-center justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="text-xs text-text-muted mb-0.5">Public page</p>
          <p className="text-sm text-text font-mono truncate">{publicUrl}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <CopyButton text={publicUrl} />
          <a
            href={publicUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <ExternalLink className="w-4 h-4" />
            View
          </a>
        </div>
      </div>

      {/* ── Quick actions ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <ActionCard
          href={`/dashboard/leagues/${id}/teams/import`}
          icon={<Upload className="w-5 h-5 text-accent" />}
          label="Import Teams"
          description="Upload a CSV with team rosters in one shot"
          badge="CSV"
        />
        <ActionCard
          href={`/dashboard/leagues/${id}/teams/new`}
          icon={<Users className="w-5 h-5 text-text-secondary" />}
          label="Add Team"
          description="Add a single team and build the roster manually"
        />
        <ActionCard
          href={`/dashboard/leagues/${id}/games/new`}
          icon={<Calendar className="w-5 h-5 text-text-secondary" />}
          label="Schedule Games"
          description="Set game times, courts, and matchups"
        />
      </div>

      {/* ── Teams ─────────────────────────────────────────────────────────── */}
      <Section
        title="TEAMS"
        count={teamCount ?? 0}
        action={
          <Link
            href={`/dashboard/leagues/${id}/teams/new`}
            className="btn btn-secondary btn-sm"
          >
            <Plus className="w-4 h-4" />
            Add team
          </Link>
        }
      >
        {(teamCount ?? 0) === 0 ? (
          <EmptyState
            icon="👥"
            title="No teams yet"
            description={
              isTournament
                ? 'Import all your teams at once with a CSV — fastest for 30+ teams.'
                : 'Add teams individually or import them from a spreadsheet.'
            }
            actions={[
              { label: 'Import via CSV', href: `/dashboard/leagues/${id}/teams/import`, primary: true },
              { label: 'Add manually', href: `/dashboard/leagues/${id}/teams/new` },
            ]}
          />
        ) : (
          <Link
            href={`/dashboard/leagues/${id}/teams`}
            className="flex items-center justify-between text-sm text-text-muted hover:text-accent transition-colors"
          >
            <span>View all {teamCount} teams</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        )}
      </Section>

      {/* ── Games ─────────────────────────────────────────────────────────── */}
      <Section
        title="SCHEDULE"
        count={gameCount ?? 0}
        action={
          <Link
            href={`/dashboard/leagues/${id}/games/new`}
            className="btn btn-secondary btn-sm"
          >
            <Plus className="w-4 h-4" />
            Add game
          </Link>
        }
      >
        {(gameCount ?? 0) === 0 ? (
          <EmptyState
            icon="📅"
            title="No games scheduled"
            description={
              isTournament
                ? 'Add your pool or bracket games once teams are set.'
                : 'Build the round-robin schedule once your teams are in.'
            }
            actions={[
              { label: 'Schedule games', href: `/dashboard/leagues/${id}/games/new`, primary: true },
            ]}
          />
        ) : (
          <Link
            href={`/dashboard/leagues/${id}/games`}
            className="flex items-center justify-between text-sm text-text-muted hover:text-accent transition-colors"
          >
            <span>View all {gameCount} games</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        )}
      </Section>

      {/* ── Standings (season leagues only) ───────────────────────────────── */}
      {!isTournament && teams.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-text">STANDINGS</h2>
            <Link
              href={`/${org.slug}/${league.slug}#standings`}
              className="text-xs text-text-muted hover:text-accent transition-colors"
              target="_blank"
            >
              Public view ↗
            </Link>
          </div>

          <div className="space-y-6">
            {divisions.map((div) => {
              const divTeams = teamsByDivision[div.id] ?? []
              if (divTeams.length === 0) return null
              return (
                <div key={div.id} className="space-y-2">
                  {divisions.length > 1 && (
                    <p className="section-eyebrow">{div.name}</p>
                  )}
                  <StandingsTable
                    teams={divTeams.map((t) => ({
                      ...t,
                      href: `/${org.slug}/${league.slug}/teams/${t.id}`,
                    }))}
                  />
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Settings summary ──────────────────────────────────────────────── */}
      <div className="bg-surface border border-border rounded-xl p-4">
        <h3 className="font-display text-sm text-text-muted mb-3">GAME SETTINGS</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            {
              label: 'Periods',
              value: league.quarter_count === 4 ? '4 Quarters' : '2 Halves',
            },
            { label: 'Period length', value: `${league.game_length_minutes} min` },
            {
              label: 'Stats',
              value:
                league.stat_detail === 'lite'
                  ? 'Lite'
                  : league.stat_detail === 'standard'
                  ? 'Standard'
                  : 'Full',
            },
            {
              label: 'Visibility',
              value: league.is_public ? 'Public' : 'Private',
            },
          ].map((item) => (
            <div key={item.label}>
              <p className="text-xs text-text-muted">{item.label}</p>
              <p className="text-sm text-text font-medium mt-0.5">{item.value}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ─── Section wrapper ────────────────────────────────────────────────────── */

function Section({
  title,
  count,
  action,
  children,
}: {
  title: string
  count: number
  action: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-display text-xl text-text">{title}</h2>
          {count > 0 && (
            <span className="text-xs bg-surface-2 text-text-muted px-2 py-0.5 rounded-full">
              {count}
            </span>
          )}
        </div>
        {action}
      </div>
      <div className="card p-4">{children}</div>
    </div>
  )
}

/* ─── Action card ─────────────────────────────────────────────────────────── */

function ActionCard({
  href,
  icon,
  label,
  description,
  badge,
}: {
  href: string
  icon: React.ReactNode
  label: string
  description: string
  badge?: string
}) {
  return (
    <Link href={href} className="card card-hover p-4 space-y-2 block">
      <div className="flex items-center justify-between">
        {icon}
        {badge && <span className="badge text-xs">{badge}</span>}
      </div>
      <div>
        <p className="font-semibold text-text text-sm">{label}</p>
        <p className="text-xs text-text-muted mt-0.5 leading-relaxed">{description}</p>
      </div>
    </Link>
  )
}

/* ─── Empty state ─────────────────────────────────────────────────────────── */

function EmptyState({
  icon,
  title,
  description,
  actions,
}: {
  icon: string
  title: string
  description: string
  actions: { label: string; href: string; primary?: boolean }[]
}) {
  return (
    <div className="text-center py-6 space-y-3">
      <div className="text-4xl">{icon}</div>
      <div>
        <p className="font-semibold text-text text-sm">{title}</p>
        <p className="text-xs text-text-muted mt-1 max-w-xs mx-auto">{description}</p>
      </div>
      <div className="flex items-center justify-center gap-2 flex-wrap">
        {actions.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className={a.primary ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          >
            {a.label}
          </Link>
        ))}
      </div>
    </div>
  )
}
