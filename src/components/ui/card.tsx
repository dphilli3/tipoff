import * as React from 'react'
import { cn } from '@/lib/utils/cn'

/* ─── Card ───────────────────────────────────────────────────────────────── */

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  hoverable?: boolean
  accent?: boolean
}

export function Card({ className, hoverable, accent, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'bg-surface border border-border rounded-xl',
        hoverable && 'transition-all duration-200 hover:border-border-2 hover:bg-surface-2 cursor-pointer',
        accent && 'border-accent/30 shadow-accent-sm',
        className
      )}
      {...props}
    />
  )
}

/* ─── Card Header ────────────────────────────────────────────────────────── */

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex flex-col gap-1 px-5 pt-5', className)}
      {...props}
    />
  )
}

/* ─── Card Title ─────────────────────────────────────────────────────────── */

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('font-sans font-semibold text-text text-base', className)}
      {...props}
    />
  )
}

/* ─── Card Description ───────────────────────────────────────────────────── */

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={cn('text-sm text-text-secondary', className)}
      {...props}
    />
  )
}

/* ─── Card Content ───────────────────────────────────────────────────────── */

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('px-5 py-4', className)}
      {...props}
    />
  )
}

/* ─── Card Footer ────────────────────────────────────────────────────────── */

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('flex items-center px-5 pb-5 pt-2', className)}
      {...props}
    />
  )
}

/* ─── Stat Card ──────────────────────────────────────────────────────────── */

interface StatCardProps {
  label: string
  value: string | number
  subtitle?: string
  icon?: React.ReactNode
  accent?: boolean
  className?: string
}

export function StatCard({ label, value, subtitle, icon, accent, className }: StatCardProps) {
  return (
    <Card className={cn('p-4 flex flex-col gap-3', className)}>
      <div className="flex items-center justify-between">
        <span className="text-xs text-text-muted uppercase tracking-wide">{label}</span>
        {icon && (
          <span className={cn('w-8 h-8 rounded-lg flex items-center justify-center', accent ? 'bg-accent-muted' : 'bg-surface-2')}>
            {icon}
          </span>
        )}
      </div>
      <div>
        <div className={cn('font-display text-3xl leading-none', accent ? 'text-accent' : 'text-text')}>
          {value}
        </div>
        {subtitle && (
          <div className="text-xs text-text-muted mt-1">{subtitle}</div>
        )}
      </div>
    </Card>
  )
}