import type { Metadata } from 'next'
import Link from 'next/link'
import { LoginForm } from './login-form'

export const metadata: Metadata = {
  title: 'Sign In',
  description: 'Sign in to your Tipoff account',
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: { redirect?: string; error?: string }
}) {
  return (
    <div className="min-h-dvh bg-bg flex flex-col items-center justify-center px-4 py-12">
      {/* Background accent */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>

      <div className="relative w-full max-w-sm">
        {/* Logo */}
        <Link href="/" className="flex justify-center mb-8 min-h-0">
          {/* stacked: 1:1 square with orange glow halo, dark bg blends — sets mood for auth */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/tipoff-stacked.svg" alt="Tipoff" className="h-28 w-28 rounded-2xl" />
        </Link>

        {/* Card */}
        <div className="bg-surface border border-border rounded-2xl p-8">
          <div className="mb-6">
            <h1 className="font-display text-3xl text-text mb-1">WELCOME BACK</h1>
            <p className="text-sm text-text-muted">Sign in to manage your leagues</p>
          </div>

          {/* Error message from OAuth or redirect */}
          {searchParams.error && (
            <div className="mb-4 p-3 bg-error/10 border border-error/20 rounded-lg text-sm text-error">
              {searchParams.error === 'OAuthSignin' && 'Error signing in with OAuth. Please try again.'}
              {searchParams.error === 'Callback' && 'Authentication callback error. Please try again.'}
              {!['OAuthSignin', 'Callback'].includes(searchParams.error) && searchParams.error}
            </div>
          )}

          <LoginForm redirectTo={searchParams.redirect} />
        </div>

        <p className="text-center text-sm text-text-muted mt-6">
          Don't have an account?{' '}
          <Link href="/signup" className="text-accent hover:text-accent-hover transition-colors">
            Sign up free
          </Link>
        </p>
      </div>
    </div>
  )
}