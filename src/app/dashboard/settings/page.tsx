import { createClient } from '@/lib/supabase/server'
import type { Organization } from '@/types/database'

export default async function SettingsPage() {
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: { user } } = await supabase.auth.getUser()

  const { data: org } = (await q
    .from('organizations')
    .select('*')
    .eq('owner_user_id', user!.id)
    .single()) as { data: Organization | null }

  const displayName = user?.user_metadata?.full_name ?? user?.email?.split('@')[0] ?? 'Director'

  return (
    <div className="space-y-8 max-w-2xl">
      <h1 className="font-display text-4xl text-text">SETTINGS</h1>

      {/* Account */}
      <section className="space-y-3">
        <h2 className="font-display text-lg text-text-muted">ACCOUNT</h2>
        <div className="card p-5 space-y-4">
          <Field label="Name" value={displayName} />
          <Field label="Email" value={user?.email ?? '—'} />
          <Field label="Subscription" value={org?.subscription_tier === 'pro' ? 'Pro' : 'Free'} />
        </div>
      </section>

      {/* Organization */}
      {org && (
        <section className="space-y-3">
          <h2 className="font-display text-lg text-text-muted">ORGANIZATION</h2>
          <div className="card p-5 space-y-4">
            <Field label="Organization name" value={org.name} />
            <Field label="URL slug" value={org.slug} mono />
          </div>
        </section>
      )}

      {/* Coming soon items */}
      <section className="space-y-3">
        <h2 className="font-display text-lg text-text-muted">COMING SOON</h2>
        <div className="card p-5 space-y-3 text-sm text-text-muted">
          {[
            'Custom branding — logo, colors',
            'Stripe Connect — collect payments',
            'Notification preferences — email & SMS',
            'Team manager permissions',
          ].map((item) => (
            <div key={item} className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-border flex-shrink-0" />
              {item}
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <span className="text-sm text-text-muted">{label}</span>
      <span className={`text-sm text-text ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  )
}
