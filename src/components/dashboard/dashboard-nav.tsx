'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { Bell, Plus, LogOut, Settings, ChevronDown, Sun, Moon } from 'lucide-react'
import { useState } from 'react'
import { useTheme } from 'next-themes'

interface DashboardNavProps {
  user: User
}

export function DashboardNav({ user }: DashboardNavProps) {
  const router = useRouter()
  const [profileOpen, setProfileOpen] = useState(false)
  const { resolvedTheme, setTheme } = useTheme()

  const displayName = user.user_metadata?.full_name ?? user.email?.split('@')[0] ?? 'User'
  const initials = displayName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  return (
    <header className="fixed top-0 inset-x-0 z-40 h-16 bg-bg border-b border-border flex items-center px-4 md:px-6 gap-4">
      {/* Logo — dark lockup on dark bg, mark on light bg */}
      <Link href="/dashboard" className="flex-shrink-0 min-h-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedTheme === 'light' ? '/brand/tipoff-mark.svg' : '/brand/tipoff-lockup-dark.svg'}
          alt="Tipoff"
          className="h-8 w-auto"
        />
      </Link>

      {/* Search — hidden on mobile */}
      <div className="hidden md:flex flex-1 max-w-md">
        <input
          type="search"
          placeholder="Search leagues, teams, players..."
          className="w-full bg-surface-2 border border-border rounded-lg px-4 py-2 text-sm text-text placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors"
        />
      </div>

      <div className="flex-1" />

      {/* Actions */}
      <div className="flex items-center gap-2">
        {/* Create new */}
        <Link href="/create" className="btn btn-primary btn-sm hidden sm:inline-flex">
          <Plus className="w-4 h-4" />
          New League
        </Link>

        {/* Theme toggle */}
        <button
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="w-9 h-9 flex items-center justify-center rounded-lg text-text-muted hover:text-text hover:bg-surface-2 transition-colors min-h-0"
          aria-label="Toggle theme"
        >
          {resolvedTheme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Notifications */}
        <button className="relative w-9 h-9 flex items-center justify-center rounded-lg text-text-muted hover:text-text hover:bg-surface-2 transition-colors min-h-0">
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent rounded-full" />
        </button>

        {/* Profile dropdown */}
        <div className="relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-lg hover:bg-surface-2 transition-colors min-h-0"
          >
            <div className="w-8 h-8 rounded-full bg-accent-muted border border-accent/30 flex items-center justify-center flex-shrink-0">
              <span className="text-xs font-bold text-accent">{initials}</span>
            </div>
            <span className="hidden md:block text-sm text-text max-w-[120px] truncate">
              {displayName}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-text-muted hidden md:block" />
          </button>

          {profileOpen && (
            <>
              {/* Backdrop */}
              <div
                className="fixed inset-0 z-10"
                onClick={() => setProfileOpen(false)}
              />
              {/* Dropdown */}
              <div className="absolute right-0 top-12 z-20 w-48 bg-surface-2 border border-border rounded-xl shadow-xl py-1 overflow-hidden">
                <div className="px-3 py-2 border-b border-border mb-1">
                  <p className="text-xs font-semibold text-text truncate">{displayName}</p>
                  <p className="text-xs text-text-muted truncate">{user.email}</p>
                </div>
                <Link
                  href="/dashboard/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-text-secondary hover:text-text hover:bg-surface transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  Settings
                </Link>
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-error hover:bg-error/10 transition-colors min-h-0"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}