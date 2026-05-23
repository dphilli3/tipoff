import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { AddGameForm } from './add-game-form'

interface Props {
  params: Promise<{ id: string }>
}

export default async function NewGamePage({ params }: Props) {
  const { id: leagueId } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Fetch teams for the home/away dropdowns
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = supabase as any

  const { data: divisions } = (await q
    .from('divisions')
    .select('id')
    .eq('league_id', leagueId)) as { data: { id: string }[] | null }

  const divisionIds = (divisions ?? []).map((d) => d.id)

  const { data: teamsData } = divisionIds.length
    ? ((await q
        .from('teams')
        .select('id, name')
        .in('division_id', divisionIds)
        .order('name')) as { data: { id: string; name: string }[] | null })
    : { data: [] }

  const teams = teamsData ?? []

  return <AddGameForm leagueId={leagueId} teams={teams} />
}
