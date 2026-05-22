import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const firstName = user?.user_metadata?.full_name?.split(' ')[0] ?? 'Director'

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/tipoff-profile.svg" alt="Tipoff" className="w-24 h-24 rounded-2xl mb-8" />

      <h1 className="font-display text-5xl md:text-6xl text-text leading-none mb-4">
        YOU&apos;RE IN,{' '}
        <span className="text-gradient">{firstName.toUpperCase()}</span>
      </h1>

      <p className="text-text-secondary text-lg max-w-md mb-8 leading-relaxed">
        You&apos;re one of the first. Keep an eye on your inbox — when we go live
        you&apos;ll get first access as a founding member.
      </p>

      <Link href="/dashboard" className="btn btn-primary">
        Go to dashboard
        <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  )
}
