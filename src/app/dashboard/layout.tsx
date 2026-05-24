import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { DashboardNav } from '@/components/dashboard/dashboard-nav'
import { DashboardSidebar } from '@/components/dashboard/dashboard-sidebar'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login?redirect=/dashboard')
  }

  // Fetch orgId for the global search — best-effort, non-blocking
  const { data: orgData } = await supabase
    .from('organizations')
    .select('id')
    .eq('owner_user_id', user.id)
    .single()

  const orgId = (orgData as { id: string } | null)?.id ?? ''

  return (
    <div className="min-h-dvh bg-bg flex flex-col">
      {/* Top navigation bar */}
      <DashboardNav user={user} orgId={orgId} />

      <div className="flex flex-1 pt-16">
        {/* Sidebar — desktop only */}
        <DashboardSidebar className="hidden lg:flex" />

        {/* Main content */}
        <main className="flex-1 lg:ml-60 p-4 md:p-6 pb-24 lg:pb-6 max-w-[1400px]">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <MobileBottomNav />
    </div>
  )
}

function MobileBottomNav() {
  return (
    <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border pb-safe">
      <div className="flex items-center justify-around h-16">
        {[
          { href: '/dashboard', label: 'Home', icon: '🏠' },
          { href: '/dashboard/leagues', label: 'Leagues', icon: '🏆' },
          { href: '/dashboard/games', label: 'Schedule', icon: '📅' },
          { href: '/dashboard/settings', label: 'Settings', icon: '⚙️' },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="flex flex-col items-center gap-1 px-4 text-text-muted hover:text-accent transition-colors"
          >
            <span className="text-xl leading-none">{item.icon}</span>
            <span className="text-xs">{item.label}</span>
          </a>
        ))}
      </div>
    </nav>
  )
}