import type { Metadata } from 'next'
import Link from 'next/link'
import { SignupForm } from './signup-form'

export const metadata: Metadata = {
  title: 'Create Your Free Account',
  description: 'Start running your basketball league on Tipoff — free forever.',
}

export default function SignupPage({
  searchParams,
}: {
  searchParams: { plan?: string }
}) {
  return (
    <div className="min-h-dvh bg-bg flex flex-col items-center justify-center px-4 py-12">
      {/* Background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        <Link href="/" className="flex justify-center mb-8 min-h-0">
          {/* stacked: 1:1 square with orange glow halo, dark bg blends — sets mood for auth */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/tipoff-stacked.svg" alt="Tipoff" className="h-28 w-28 rounded-2xl" />
        </Link>

        <div className="bg-surface border border-border rounded-2xl p-8">
          <div className="mb-6">
            <h1 className="font-display text-3xl text-text mb-1">CREATE ACCOUNT</h1>
            <p className="text-sm text-text-muted">
              {searchParams.plan === 'director'
                ? 'Start your free 14-day Director trial'
                : 'Start running your league for free'}
            </p>
          </div>

          <SignupForm plan={searchParams.plan} />
        </div>

        <p className="text-center text-sm text-text-muted mt-6">
          Already have an account?{' '}
          <Link href="/login" className="text-accent hover:text-accent-hover transition-colors">
            Sign in
          </Link>
        </p>

        <p className="text-center text-xs text-text-muted mt-3">
          By signing up, you agree to our{' '}
          <Link href="/terms" className="underline hover:text-text transition-colors">Terms</Link>
          {' '}and{' '}
          <Link href="/privacy" className="underline hover:text-text transition-colors">Privacy Policy</Link>
        </p>
      </div>
    </div>
  )
}