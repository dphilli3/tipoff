import Link from 'next/link'
import { ArrowLeft, Clock } from 'lucide-react'

interface Props {
  params: Promise<{ id: string; gameId: string }>
}

export default async function ScorekeeperSetupPage({ params }: Props) {
  const { id: leagueId } = await params

  return (
    <div className="max-w-md space-y-6">
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/leagues/${leagueId}/games`}
          className="text-text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <h1 className="font-display text-3xl text-text leading-none">SCOREKEEPER</h1>
      </div>

      <div className="card p-8 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-surface-2 border border-border flex items-center justify-center mx-auto">
          <Clock className="w-6 h-6 text-text-muted" />
        </div>
        <div>
          <p className="font-semibold text-text">Coming June 26</p>
          <p className="text-text-muted text-sm mt-1 max-w-xs mx-auto">
            Scorekeeper handoff — tokenized URL, QR code, and 6-digit PIN — is the next major build.
          </p>
        </div>
        <Link
          href={`/dashboard/leagues/${leagueId}/games`}
          className="btn btn-secondary btn-sm inline-flex"
        >
          Back to schedule
        </Link>
      </div>
    </div>
  )
}
