import { format, formatDistanceToNow, parseISO } from 'date-fns'

/**
 * Format a dollar amount from cents to a display string.
 * @param cents - amount in cents (e.g. 4900 = $49.00)
 */
export function formatCurrency(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

/**
 * Format a dollar amount from dollars (not cents).
 */
export function formatDollars(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format a game date: "Tue, May 13 · 7:00 PM"
 */
export function formatGameDateTime(iso: string): string {
  return format(parseISO(iso), "EEE, MMM d · h:mm a")
}

/**
 * Format a short date: "May 13"
 */
export function formatShortDate(iso: string): string {
  return format(parseISO(iso), 'MMM d')
}

/**
 * Format a full date: "Tuesday, May 13, 2025"
 */
export function formatFullDate(iso: string): string {
  return format(parseISO(iso), 'EEEE, MMMM d, yyyy')
}

/**
 * Format time only: "7:00 PM"
 */
export function formatTime(iso: string): string {
  return format(parseISO(iso), 'h:mm a')
}

/**
 * Relative time: "3 hours ago", "in 2 days"
 */
export function formatRelative(iso: string): string {
  return formatDistanceToNow(parseISO(iso), { addSuffix: true })
}

/**
 * Format a basketball stat with 1 decimal.
 * Returns '--' if undefined/null.
 */
export function formatStat(value: number | null | undefined, decimals = 1): string {
  if (value == null) return '--'
  return value.toFixed(decimals)
}

/**
 * Format a percentage (0-100): "45.2%"
 */
export function formatPct(value: number | null | undefined): string {
  if (value == null) return '--'
  return `${value.toFixed(1)}%`
}

/**
 * Slugify a string for use in URLs.
 */
export function slugify(str: string): string {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Generate a random 6-digit PIN code.
 */
export function generatePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/**
 * Truncate text to a max length with ellipsis.
 */
export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str
  return str.slice(0, maxLength - 3) + '...'
}