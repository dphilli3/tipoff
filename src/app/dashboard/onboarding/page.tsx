import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const firstName = user?.user_metadata?.full_name?.split(' ')[0] ?? 'Director'

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] text-center px-4">
      {/* Icon */}
      {/* profile: clean centered mark on dark bg, app-native feel for in-product moments */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/tipoff-profile.svg" alt="Tipoff" className="w-24 h-24 rounded-2xl mb-8" />

      {/* Headline */}
      <h1 className="font-display text-5xl md:text-6xl text-text leading-none mb-4">
        YOU&apos;RE IN,{' '}
        <span className="text-gradient">{firstName.toUpperCase()}</span>
      </h1>

      <p className="text-text-secondary text-lg max-w-md mb-8 leading-relaxed">
        We&apos;ve got your spot in the Tipoff early access program. We&apos;re personally
        onboarding our first directors — someone from the team will reach out shortly
        to get your league set up.
      </p>

      {/* What's coming */}
      <div className="bg-surface border border-border rounded-2xl p-6 max-w-sm w-full mb-8 text-left">
        <p className="text-xs text-text-muted font-semibold uppercase tracking-widest mb-4">
          What happens next
        </p>
        <ul className="space-y-3">
          {[
            "We'll email you within 24 hours",
            'Quick 15-min call to set up your org',
            'Your league goes live — first season free',
          ].map((step) => (
            <li key={step} className="flex items-start gap-3 text-sm text-text-secondary">
              <CheckCircle2 className="w-4 h-4 text-accent flex-shrink-0 mt-0.5" />
              {step}
            </li>
          ))}
        </ul>
      </div>

      {/* CTAs */}
      <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
        <Link href="/dashboard" className="btn btn-primary flex-1">
          Go to dashboard
          <ArrowRight className="w-4 h-4" />
        </Link>
        <Link
          href="mailto:hello@tipoff.app?subject=Early access — league setup"
          className="btn btn-secondary flex-1"
        >
          Email us directly
        </Link>
      </div>

      <p className="text-xs text-text-muted mt-6">
        Questions? Hit us at{' '}
        <a href="mailto:hello@tipoff.app" className="text-accent hover:underline">
          hello@tipoff.app
        </a>
      </p>
    </div>
  )
}
