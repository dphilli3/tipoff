'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

export default function ScorekeeperPinPage() {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleDigit(d: string) {
    if (pin.length < 6) setPin((p) => p + d)
  }

  function handleDelete() {
    setPin((p) => p.slice(0, -1))
    setError(null)
  }

  function handleSubmit() {
    if (pin.length !== 6) return
    setError(null)
    startTransition(async () => {
      const res = await fetch('/api/scorekeeper/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        setError(data.error ?? 'PIN not found. Check with your director.')
        setPin('')
        return
      }
      const { token } = await res.json()
      router.push(`/scorekeeper/${token}`)
    })
  }

  const digits = ['1','2','3','4','5','6','7','8','9','','0','⌫']

  return (
    <div className="min-h-dvh bg-bg flex flex-col items-center justify-center p-6 gap-8">
      {/* Logo */}
      <Image src="/brand/tipoff-lockup-dark.svg" alt="Tipoff" width={120} height={32} priority />

      <div className="w-full max-w-xs space-y-6">
        <div className="text-center space-y-1">
          <h1 className="font-display text-3xl text-text">ENTER PIN</h1>
          <p className="text-sm text-text-muted">Get the 6-digit code from your league director</p>
        </div>

        {/* PIN display */}
        <div className="flex justify-center gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className={`w-10 h-12 rounded-lg border flex items-center justify-center font-mono text-2xl font-bold transition-all ${
                i < pin.length
                  ? 'border-accent bg-accent/10 text-accent'
                  : i === pin.length
                  ? 'border-accent/50 bg-surface'
                  : 'border-border bg-surface text-text-muted'
              }`}
            >
              {i < pin.length ? pin[i] : ''}
            </div>
          ))}
        </div>

        {error && (
          <p className="text-center text-sm text-red-400">{error}</p>
        )}

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-3">
          {digits.map((d, i) => {
            if (d === '') return <div key={i} />
            const isDelete = d === '⌫'
            const isDisabled = isPending || (!isDelete && pin.length === 6)
            return (
              <button
                key={i}
                onClick={() => isDelete ? handleDelete() : handleDigit(d)}
                disabled={isDisabled}
                className={`h-14 rounded-xl text-xl font-semibold transition-all active:scale-95 ${
                  isDelete
                    ? 'bg-surface-2 text-text-muted hover:bg-surface-2/80'
                    : 'bg-surface-2 text-text hover:bg-surface-2/80'
                } disabled:opacity-40`}
              >
                {d}
              </button>
            )
          })}
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={pin.length !== 6 || isPending}
          className="btn btn-primary w-full h-14 text-lg"
        >
          {isPending ? 'Finding game…' : 'Join game →'}
        </button>
      </div>
    </div>
  )
}
