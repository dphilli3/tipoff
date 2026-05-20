'use client'

import * as React from 'react'
import { cn } from '@/lib/utils/cn'

/* ─── Variants ───────────────────────────────────────────────────────────── */

const variants = {
  primary: 'bg-accent text-white hover:bg-accent-hover shadow-accent-sm hover:shadow-accent active:scale-95',
  secondary: 'bg-surface-2 text-text border border-border hover:border-border-2 hover:bg-surface active:scale-95',
  ghost: 'text-text-secondary hover:text-text hover:bg-surface-2 active:scale-95',
  gold: 'bg-gold text-bg font-bold hover:brightness-110 active:scale-95 shadow-gold-sm',
  danger: 'bg-error/10 text-error border border-error/20 hover:bg-error/20 active:scale-95',
  outline: 'border border-border text-text hover:border-border-2 active:scale-95',
} as const

const sizes = {
  sm: 'text-xs px-3 py-1.5 rounded-lg gap-1.5',
  md: 'text-sm px-4 py-2.5 rounded-lg gap-2 min-h-touch',
  lg: 'text-base px-6 py-4 rounded-xl gap-2.5 min-h-touch-lg',
} as const

type Variant = keyof typeof variants
type Size = keyof typeof sizes

/* ─── Props ──────────────────────────────────────────────────────────────── */

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  fullWidth?: boolean
  asChild?: boolean
}

/* ─── Component ──────────────────────────────────────────────────────────── */

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={cn(
          // Base
          'inline-flex items-center justify-center font-sans font-semibold',
          'transition-all duration-150 focus-visible:outline-none',
          'focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-bg',
          'disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none',
          // Variant
          variants[variant],
          // Size
          sizes[size],
          // Width
          fullWidth && 'w-full',
          className
        )}
        disabled={disabled || loading}
        aria-busy={loading}
        {...props}
      >
        {loading ? (
          <>
            <svg
              className="animate-spin h-4 w-4 flex-shrink-0"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </button>
    )
  }
)

Button.displayName = 'Button'