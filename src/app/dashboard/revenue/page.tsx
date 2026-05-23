import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { formatDollars } from '@/lib/utils/format'

interface RegistrationRow {
  amount_cents: number
  platform_fee_cents: number
  status: string
  paid_at: string | null
  league_id: string
}

interface LeagueRow {
  id: string
  name: string
}

export default async function RevenuePage() {
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: { user } } = await supabase.auth.getUser()

  const { data: org } = (await q
    .from('organizations')
    .select('id, stripe_account_id, stripe_charges_enabled')
    .eq('owner_user_id', user!.id)
    .single()) as { data: { id: string; stripe_account_id: string | null; stripe_charges_enabled: boolean } | null }

  const { data: leaguesData } = org
    ? ((await q
        .from('leagues')
        .select('id, name')
        .eq('organization_id', org.id)) as { data: LeagueRow[] | null })
    : { data: [] }

  const leagues = leaguesData ?? []
  const leagueIds = leagues.map((l) => l.id)
  const leagueMap = new Map(leagues.map((l) => [l.id, l.name]))

  const { data: regData } = leagueIds.length
    ? ((await q
        .from('registrations')
        .select('amount_cents, platform_fee_cents, status, paid_at, league_id')
        .in('league_id', leagueIds)
        .order('paid_at', { ascending: false })) as { data: RegistrationRow[] | null })
    : { data: [] }

  const registrations = regData ?? []
  const paid = registrations.filter((r) => r.status === 'paid')
  const totalRevenue = paid.reduce((sum, r) => sum + r.amount_cents, 0)
  const totalFees = paid.reduce((sum, r) => sum + r.platform_fee_cents, 0)
  const totalNet = totalRevenue - totalFees

  // Revenue by league
  const byLeague = new Map<string, { gross: number; fees: number; count: number }>()
  for (const r of paid) {
    const cur = byLeague.get(r.league_id) ?? { gross: 0, fees: 0, count: 0 }
    byLeague.set(r.league_id, {
      gross: cur.gross + r.amount_cents,
      fees: cur.fees + r.platform_fee_cents,
      count: cur.count + 1,
    })
  }

  const stripeConnected = org?.stripe_charges_enabled

  return (
    <div className="space-y-8 max-w-3xl">
      <h1 className="font-display text-4xl text-text">REVENUE</h1>

      {/* Stripe Connect CTA */}
      {!stripeConnected && (
        <div className="bg-gold/10 border border-gold/30 rounded-xl p-5 space-y-2">
          <p className="font-semibold text-gold text-sm">Connect Stripe to collect payments</p>
          <p className="text-text-muted text-xs">
            Once connected, registration fees flow directly to your bank account.
            Tipoff takes a small platform fee — you keep the rest.
          </p>
          <button disabled className="btn btn-sm opacity-50 cursor-not-allowed mt-1">
            Connect Stripe — coming soon
          </button>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Gross revenue', value: formatDollars(totalRevenue) },
          { label: 'Platform fees', value: formatDollars(totalFees) },
          { label: 'Net to you', value: formatDollars(totalNet), accent: true },
        ].map((stat) => (
          <div key={stat.label} className="card p-4">
            <p className={`font-display text-2xl leading-none ${stat.accent ? 'text-gold' : 'text-text'}`}>
              {stat.value}
            </p>
            <p className="text-xs text-text-muted mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Empty state */}
      {paid.length === 0 && (
        <div className="card p-10 text-center space-y-3">
          <div className="text-5xl">💵</div>
          <p className="font-semibold text-text">No registrations yet</p>
          <p className="text-text-muted text-sm max-w-xs mx-auto">
            Once you open registration and connect Stripe, payments will appear here.
          </p>
          <Link href="/dashboard/leagues" className="btn btn-secondary btn-sm inline-flex">
            View leagues
          </Link>
        </div>
      )}

      {/* By league */}
      {byLeague.size > 0 && (
        <div className="space-y-3">
          <h2 className="font-display text-xl text-text">BY LEAGUE</h2>
          <div className="card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-2">
                  <th className="text-left px-5 py-3 text-xs text-text-muted font-medium">League</th>
                  <th className="text-center px-4 py-3 text-xs text-text-muted font-medium">Registrations</th>
                  <th className="text-right px-5 py-3 text-xs text-text-muted font-medium">Gross</th>
                  <th className="text-right px-5 py-3 text-xs text-text-muted font-medium">Net</th>
                </tr>
              </thead>
              <tbody>
                {Array.from(byLeague.entries()).map(([leagueId, data]) => (
                  <tr key={leagueId} className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors">
                    <td className="px-5 py-3 font-medium text-text">
                      <Link
                        href={`/dashboard/leagues/${leagueId}`}
                        className="hover:text-accent transition-colors"
                      >
                        {leagueMap.get(leagueId) ?? 'League'}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-center text-text-muted">{data.count}</td>
                    <td className="px-5 py-3 text-right font-mono text-text">{formatDollars(data.gross)}</td>
                    <td className="px-5 py-3 text-right font-mono text-gold">{formatDollars(data.gross - data.fees)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
