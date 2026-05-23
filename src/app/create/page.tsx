import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { CreateWizard } from './create-wizard'

export const metadata = {
  title: 'Create — Tipoff',
}

export default async function CreatePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login?redirect=/create')

  const { data: org } = await supabase
    .from('organizations')
    .select('id')
    .eq('owner_user_id', user.id)
    .single()

  return <CreateWizard hasOrg={!!org} />
}
