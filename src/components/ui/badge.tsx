import * as React from 'react'
import { cn } from '@/lib/utils/cn'

const variants = {
  accent: 'bg-accent-muted text-accent border border-accent/20',
  gold: 'bg-gold-muted text-gold border border-gold/20',
  success: 'bg-success/10 text-success border border-success/20',
  error: 'bg-error/10 text-error border border-error/20',
  warning: 'bg-warning/10 text-warning border border-warning/20',
  info: 'bg-info/10 text-info border border-info/20',
  muted: 'bg-surface-2 text-text-secondary border border-border',
  outline: 'border border-border text-text-secondary',
  live: 'bg-accent text-white',
} as const

type BadgeVariant = keyof typeof variants

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
  dot?: boolean
}

export function Badge({
  className,
  variant = 'muted',
  dot = false,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full',
        variants[variant],
        className
      )}
      {...props}
    >
      {dot && (
        <span
          className={cn(
            'w-1.5 h-1.5 rounded-full flex-shrink-0',
            variant === 'live' ? 'bg-white animate-pulse-dot' : 'bg-current animate-pulse-dot'
          )}
        />
      )}
      {children}
    </span>
  )
}

/* ─── Live Badge ─────────────────────────────────────────────────────────── */

export function LiveBadge({ className }: { className?: string }) {
  return (
    <Badge variant="live" dot className={className}>
      LIVE
    </Badge>
  )
}

/* ─── Status Badge ───────────────────────────────────────────────────────── */

type GameStatus = 'scheduled' | 'in_progress' | 'final' | 'forfeited' | 'cancelled'
type LeagueStatus = 'draft' | 'registration_open' | 'active' | 'completed' | 'archived'

const GAME_STATUS_MAP: Record<GameStatus, { variant: BadgeVariant; label: string }> = {
  scheduled:   { variant: 'muted',   label: 'Scheduled' },
  in_progress: { variant: 'live',    label: 'Live'      },
  final:       { variant: 'success', label: 'Final'     },
  forfeited:   { variant: 'warning', label: 'Forfeited' },
  cancelled:   { variant: 'error',   label: 'Cancelled' },
}

const LEAGUE_STATUS_MAP: Record<LeagueStatus, { variant: BadgeVariant; label: string }> = {
  draft: { variant: 'muted', label: 'Draft' },
  registration_open: { variant: 'gold', label: 'Reg. Open' },
  active: { variant: 'accent', label: 'Active' },
  completed: { variant: 'success', label: 'Completed' },
  archived: { variant: 'muted', label: 'Archived' },
}

export function GameStatusBadge({ status }: { status: GameStatus }) {
  const { variant, label } = GAME_STATUS_MAP[status]
  return (
    <Badge variant={variant} dot={status === 'in_progress'}>
      {label}
    </Badge>
  )
}

export function LeagueStatusBadge({ status }: { status: LeagueStatus }) {
  const { variant, label } = LEAGUE_STATUS_MAP[status]
  return <Badge variant={variant}>{label}</Badge>
}