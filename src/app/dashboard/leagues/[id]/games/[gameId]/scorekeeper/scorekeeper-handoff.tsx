'use client'

import { useState, useTransition } from 'react'
import { Copy, Check, RefreshCw, ExternalLink } from 'lucide-react'

interface Props {
  gameId: string
  leagueId: string
  scorekeeperUrl: string
  pin: string | null
  status: string
}

export function ScorekeeperHandoff({ gameId, scorekeeperUrl, pin: initialPin, status }: Props) {
  const [pin, setPin] = useState(initialPin)
  const [url, setUrl] = useState(scorekeeperUrl)
  const [copied, setCopied] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [regenError, setRegenError] = useState<string | null>(null)

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback: select the text
    }
  }

  function regenerate() {
    setRegenError(null)
    startTransition(async () => {
      const res = await fetch(`/api/games/${gameId}/token`, { method: 'POST' })
      if (!res.ok) {
        setRegenError('Failed to regenerate — try again.')
        return
      }
      const { token, pin: newPin } = await res.json()
      const base = url.split('/scorekeeper/')[0]
      setUrl(`${base}/scorekeeper/${token}`)
      setPin(newPin)
    })
  }

  const isFinal = status === 'final'

  return (
    <div className="space-y-4">
      {/* QR Code */}
      <div className="card p-6 flex flex-col items-center gap-4">
        <p className="text-sm font-medium text-text-muted uppercase tracking-wider">Scan to open</p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&format=svg&color=f5f5f5&bgcolor=141414&data=${encodeURIComponent(url)}`}
          alt="Scorekeeper QR code"
          width={220}
          height={220}
          className="rounded-xl"
        />
        <p className="text-xs text-text-muted text-center max-w-xs">
          Show this to your scorekeeper — they scan with their phone camera, no app needed.
        </p>
      </div>

      {/* PIN */}
      <div className="card p-5 space-y-2">
        <p className="text-xs text-text-muted uppercase tracking-wider">Verbal PIN — no phone needed</p>
        <p className="font-mono text-4xl font-bold text-text tracking-[0.2em]">
          {pin ? pin.replace(/(\d{3})(\d{3})/, '$1 $2') : '------'}
        </p>
        <p className="text-xs text-text-muted">
          Read these 6 digits aloud → scorekeeper opens{' '}
          <span className="font-mono text-text">
            {(process.env.NEXT_PUBLIC_APP_URL ?? 'https://gettipoff.vercel.app').replace(/^https?:\/\//, '')}/scorekeeper
          </span>{' '}
          and types them in.
        </p>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <button
          onClick={copyLink}
          className="btn btn-secondary flex-1"
        >
          {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
          {copied ? 'Copied!' : 'Copy direct link'}
        </button>

        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary"
          title="Open scorekeeper in new tab"
        >
          <ExternalLink className="w-4 h-4" />
        </a>

        {!isFinal && (
          <button
            onClick={regenerate}
            disabled={isPending}
            className="btn btn-secondary"
            title="Regenerate token — invalidates old link"
          >
            <RefreshCw className={`w-4 h-4 ${isPending ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {regenError && <p className="text-sm text-red-400">{regenError}</p>}

      {!isFinal && (
        <p className="text-xs text-text-muted">
          Use &ldquo;Regenerate&rdquo; to invalidate the current link if you need to swap scorekeepers mid-game.
        </p>
      )}

      {isFinal && (
        <p className="text-xs text-text-muted">
          This game is final. The scorekeeper link is no longer active.
        </p>
      )}
    </div>
  )
}
