import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { LeagueSettingsForm } from './settings-form'
import type { League, Organization } from '@/types/database'

interface Props {
  params: Promise<{ id: string }>
}

export default async function LeagueSettingsPage({ params }: Props) {
  const { id: leagueId } = await params
  const supabase = await createClient()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: { user } } = await supabase.auth.getUser()

  const { data: leagueData } = (await q
    .from('leagues')
    .select('*')
    .eq('id', leagueId)
    .single()) as { data: League | null }

  if (!leagueData) notFound()

  // Verify ownership
  const { data: org } = (await q
    .from('organizations')
    .select('id, slug')
    .eq('id', leagueData.organization_id)
    .eq('owner_user_id', user!.id)
    .single()) as { data: Pick<Organization, 'id' | 'slug'> | null }

  if (!org) notFound()

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/leagues/${leagueId}`}
          className="text-text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <p className="section-eyebrow">{leagueData.name}</p>
          <h1 className="font-display text-3xl text-text leading-none">SETTINGS</h1>
        </div>
      </div>

      <LeagueSettingsForm league={leagueData} leagueId={leagueId} orgSlug={org.slug} />
    </div>
  )
}
