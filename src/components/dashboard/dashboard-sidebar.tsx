'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils/cn'
import {
  LayoutDashboard,
  Trophy,
  Medal,
  Calendar,
  Users,
  BarChart3,
  DollarSign,
  Settings,
  Plus,
} from 'lucide-react'

const NAV_ITEMS = [
  {
    label: 'Overview',
    href: '/dashboard',
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: 'Leagues',
    href: '/dashboard/leagues',
    icon: Trophy,
  },
  {
    label: 'Tournaments',
    href: '/dashboard/tournaments',
    icon: Medal,
  },
  {
    label: 'Schedule',
    href: '/dashboard/games',
    icon: Calendar,
  },
  {
    label: 'Teams',
    href: '/dashboard/teams',
    icon: Users,
  },
  {
    label: 'Stats',
    href: '/dashboard/stats',
    icon: BarChart3,
  },
  {
    label: 'Revenue',
    href: '/dashboard/revenue',
    icon: DollarSign,
  },
]

interface DashboardSidebarProps {
  className?: string
}

export function DashboardSidebar({ className }: DashboardSidebarProps) {
  const pathname = usePathname()

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href
    return pathname.startsWith(href)
  }

  return (
    <aside
      className={cn(
        'fixed left-0 top-16 bottom-0 w-60 flex flex-col border-r border-border bg-bg z-30 px-3 py-4',
        className
      )}
    >
      {/* Create button */}
      <Link
        href="/create"
        className="btn btn-primary btn-sm w-full mb-6"
      >
        <Plus className="w-4 h-4" />
        Create New
      </Link>

      {/* Nav links */}
      <nav className="flex-1 space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href, item.exact)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
                active
                  ? 'bg-accent-muted text-accent font-medium'
                  : 'text-text-secondary hover:text-text hover:bg-surface-2'
              )}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Bottom: Settings */}
      <div className="border-t border-border pt-3 mt-3">
        <Link
          href="/dashboard/settings"
          className={cn(
            'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150',
            isActive('/dashboard/settings')
              ? 'bg-accent-muted text-accent font-medium'
              : 'text-text-secondary hover:text-text hover:bg-surface-2'
          )}
        >
          <Settings className="w-4 h-4 flex-shrink-0" />
          Settings
        </Link>
      </div>
    </aside>
  )
}