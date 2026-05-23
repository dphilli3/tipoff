import Link from 'next/link'
import { Plus } from 'lucide-react'
import { EventList } from '../_components/event-list'

export default function TournamentsPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-4xl text-text">TOURNAMENTS</h1>
        <Link href="/create" className="btn btn-primary btn-sm">
          <Plus className="w-4 h-4" />
          Create New
        </Link>
      </div>
      <EventList leagueType="tournament" />
    </div>
  )
}
