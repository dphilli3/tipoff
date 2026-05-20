'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Mail, CheckCircle2 } from 'lucide-react'

interface SignupFormProps {
  plan?: string
}

export function SignupForm({ plan }: SignupFormProps) {
  const router = useRouter()
  const [step, setStep] = useState<'form' | 'verify'>('form')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  async function handleGoogleSignup() {
    setLoading(true)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?redirect=/dashboard/onboarding`,
      },
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          plan: plan ?? 'starter',
        },
        emailRedirectTo: `${window.location.origin}/auth/callback?redirect=/dashboard/onboarding`,
      },
    })

    setLoading(false)

    if (error) {
      setError(error.message)
      return
    }

    setStep('verify')
  }

  if (step === 'verify') {
    return (
      <div className="text-center py-4">
        <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-success" />
        </div>
        <h2 className="font-semibold text-text mb-2">Verify your email</h2>
        <p className="text-sm text-text-muted mb-6">
          We sent a confirmation link to{' '}
          <strong className="text-text">{email}</strong>.
          Click it to activate your account.
        </p>
        <p className="text-xs text-text-muted">
          Didn't get it?{' '}
          <button
            onClick={handleSignup}
            className="text-accent hover:text-accent-hover transition-colors min-h-0"
          >
            Resend email
          </button>
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Google */}
      <Button
        type="button"
        variant="secondary"
        fullWidth
        onClick={handleGoogleSignup}
        disabled={loading}
      >
        <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
        </svg>
        Continue with Google
      </Button>

      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-text-muted">or</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      <form onSubmit={handleSignup} className="space-y-3">
        <Input
          type="text"
          label="Full name"
          placeholder="Your name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
          minLength={2}
        />

        <Input
          type="email"
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          leftIcon={<Mail className="w-4 h-4" />}
        />

        <Input
          type="password"
          label="Password"
          placeholder="Min 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
          minLength={8}
          hint="Use a mix of letters, numbers, and symbols"
        />

        {error && (
          <p className="text-xs text-error" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" fullWidth loading={loading}>
          Create free account
        </Button>
      </form>
    </div>
  )
}