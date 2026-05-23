'use client'

/**
 * /dashboard/leagues/[id]/teams/import
 *
 * CSV bulk import — teams + players in one shot.
 *
 * Expected columns (order-independent, case-insensitive):
 *   team_name  | team          (required)
 *   player_name| player | name (required)
 *   jersey_number | jersey | number | # (optional)
 *   position   | pos          (optional)
 *
 * Flow: upload file → parse + preview → import → redirect to league page
 */

import { useCallback, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Upload, Download, AlertCircle, CheckCircle2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ImportRow, ImportResult } from '@/app/api/leagues/[id]/import/route'

/* ─── CSV Parsing ────────────────────────────────────────────────────────── */

interface ParsedRow extends ImportRow {
  _line: number // for error reporting
}

const TEAM_COLS = ['team_name', 'team']
const PLAYER_COLS = ['player_name', 'player', 'name', 'full_name']
const JERSEY_COLS = ['jersey_number', 'jersey', 'number', '#', 'no']
const POSITION_COLS = ['position', 'pos']

function findCol(headers: string[], candidates: string[]): number {
  for (const c of candidates) {
    const i = headers.indexOf(c)
    if (i !== -1) return i
  }
  return -1
}

function parseCSV(text: string): { rows: ParsedRow[]; parseErrors: string[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  if (lines.length < 2) {
    return { rows: [], parseErrors: ['File is empty or has only a header row.'] }
  }

  // Split a CSV line respecting quoted fields
  function splitLine(line: string): string[] {
    const result: string[] = []
    let current = ''
    let inQuotes = false
    for (const ch of line) {
      if (ch === '"') { inQuotes = !inQuotes; continue }
      if (ch === ',' && !inQuotes) { result.push(current.trim()); current = ''; continue }
      current += ch
    }
    result.push(current.trim())
    return result
  }

  const headers = splitLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'))

  const teamCol = findCol(headers, TEAM_COLS)
  const playerCol = findCol(headers, PLAYER_COLS)
  const jerseyCol = findCol(headers, JERSEY_COLS)
  const positionCol = findCol(headers, POSITION_COLS)

  const parseErrors: string[] = []

  if (teamCol === -1) parseErrors.push('Missing required column: team_name (or "team")')
  if (playerCol === -1) parseErrors.push('Missing required column: player_name (or "player")')

  if (parseErrors.length > 0) return { rows: [], parseErrors }

  const rows: ParsedRow[] = []

  for (let i = 1; i < lines.length; i++) {
    const values = splitLine(lines[i])
    const teamName = values[teamCol]?.trim() ?? ''
    const playerName = values[playerCol]?.trim() ?? ''

    if (!teamName && !playerName) continue // skip blank lines

    const jerseyRaw = jerseyCol !== -1 ? values[jerseyCol]?.trim() : ''
    const jerseyNumber = jerseyRaw ? parseInt(jerseyRaw, 10) : null

    rows.push({
      _line: i + 1,
      teamName,
      playerName,
      jerseyNumber: jerseyNumber !== null && !isNaN(jerseyNumber) ? jerseyNumber : null,
      position: positionCol !== -1 ? (values[positionCol]?.trim() || null) : null,
    })
  }

  return { rows, parseErrors }
}

/* ─── Template download ──────────────────────────────────────────────────── */

const TEMPLATE_CSV = [
  'team_name,player_name,jersey_number,position',
  'Chosen Few,Marcus Johnson,23,G',
  'Chosen Few,DeShawn Williams,14,F',
  'Chosen Few,Andre Thompson,5,C',
  'Young Guns,Jaylen Carter,3,G',
  'Young Guns,Malik Robinson,11,F',
].join('\n')

function downloadTemplate() {
  const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'tipoff-roster-template.csv'
  a.click()
  URL.revokeObjectURL(url)
}

/* ─── Preview table ──────────────────────────────────────────────────────── */

function groupByTeam(rows: ParsedRow[]): Map<string, ParsedRow[]> {
  const map = new Map<string, ParsedRow[]>()
  for (const row of rows) {
    const key = row.teamName || '(no team)'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(row)
  }
  return map
}

/* ─── Page ───────────────────────────────────────────────────────────────── */

type Stage = 'upload' | 'preview' | 'importing' | 'done'

export default function ImportPage() {
  const { id: leagueId } = useParams<{ id: string }>()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [stage, setStage] = useState<Stage>('upload')
  const [isDragging, setIsDragging] = useState(false)
  const [rows, setRows] = useState<ParsedRow[]>([])
  const [parseErrors, setParseErrors] = useState<string[]>([])
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [importError, setImportError] = useState<string | null>(null)

  /* ── File handling ──────────────────────────────────────────────────── */

  const handleFile = useCallback((file: File) => {
    if (!file.name.endsWith('.csv') && file.type !== 'text/csv') {
      setParseErrors(['Please upload a .csv file.'])
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const text = e.target?.result as string
      const { rows: parsed, parseErrors: errs } = parseCSV(text)
      setParseErrors(errs)
      setRows(parsed)
      if (errs.length === 0 && parsed.length > 0) {
        setStage('preview')
      }
    }
    reader.readAsText(file)
  }, [])

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) handleFile(file)
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  /* ── Row removal ─────────────────────────────────────────────────────── */

  function removeRow(line: number) {
    setRows((prev) => prev.filter((r) => r._line !== line))
  }

  function removeTeam(teamName: string) {
    setRows((prev) => prev.filter((r) => r.teamName !== teamName))
  }

  /* ── Import ──────────────────────────────────────────────────────────── */

  async function handleImport() {
    setStage('importing')
    setImportError(null)

    try {
      const res = await fetch(`/api/leagues/${leagueId}/import`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rows }),
      })
      const data = await res.json()
      if (!res.ok) {
        setImportError(data.error ?? 'Import failed.')
        setStage('preview')
        return
      }
      setImportResult(data as ImportResult)
      setStage('done')
    } catch {
      setImportError('Network error — please try again.')
      setStage('preview')
    }
  }

  /* ── Derived state ───────────────────────────────────────────────────── */

  const grouped = groupByTeam(rows)
  const teamCount = grouped.size
  const playerCount = rows.filter((r) => r.playerName).length

  /* ── Render ──────────────────────────────────────────────────────────── */

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/leagues/${leagueId}`}
          className="text-text-muted hover:text-text transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="font-display text-3xl text-text leading-none">IMPORT TEAMS</h1>
          <p className="text-text-muted text-sm mt-0.5">
            Upload a CSV to add teams and rosters all at once
          </p>
        </div>
      </div>

      {/* Upload stage */}
      {(stage === 'upload' || (stage === 'preview' && rows.length === 0)) && (
        <UploadZone
          isDragging={isDragging}
          parseErrors={parseErrors}
          fileInputRef={fileInputRef}
          onFileChange={onFileChange}
          onDrop={onDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDownloadTemplate={downloadTemplate}
        />
      )}

      {/* Preview stage */}
      {stage === 'preview' && rows.length > 0 && (
        <>
          <div className="bg-surface border border-border rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-6">
              <Stat label="Teams" value={teamCount} />
              <Stat label="Players" value={playerCount} />
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => { setStage('upload'); setRows([]); setParseErrors([]) }}
              >
                Change file
              </Button>
              <Button onClick={handleImport} size="sm">
                Import {teamCount} team{teamCount !== 1 ? 's' : ''}
              </Button>
            </div>
          </div>

          {importError && (
            <div className="flex items-start gap-2 text-error text-sm bg-error/10 border border-error/20 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              {importError}
            </div>
          )}

          <PreviewTable grouped={grouped} onRemoveRow={removeRow} onRemoveTeam={removeTeam} />
        </>
      )}

      {/* Importing */}
      {stage === 'importing' && (
        <div className="card p-12 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-text font-medium">Importing…</p>
          <p className="text-text-muted text-sm">Creating {teamCount} teams and {playerCount} players</p>
        </div>
      )}

      {/* Done */}
      {stage === 'done' && importResult && (
        <div className="card p-8 text-center space-y-4">
          <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
          <div>
            <p className="font-display text-2xl text-text">
              {importResult.teamsCreated} TEAMS ADDED
            </p>
            <p className="text-text-muted text-sm mt-1">
              {importResult.playersCreated} players imported
            </p>
          </div>
          {importResult.errors.length > 0 && (
            <div className="text-left bg-warning/10 border border-warning/20 rounded-xl p-3 space-y-1">
              <p className="text-xs font-semibold text-warning">
                {importResult.errors.length} row{importResult.errors.length !== 1 ? 's' : ''} skipped:
              </p>
              {importResult.errors.map((e, i) => (
                <p key={i} className="text-xs text-warning/80">{e}</p>
              ))}
            </div>
          )}
          <Button
            fullWidth
            onClick={() => router.push(`/dashboard/leagues/${leagueId}`)}
          >
            Back to league
          </Button>
        </div>
      )}

      {/* Format guide — always visible unless done */}
      {stage !== 'done' && stage !== 'importing' && (
        <FormatGuide onDownload={downloadTemplate} />
      )}
    </div>
  )
}

/* ─── Upload zone ────────────────────────────────────────────────────────── */

function UploadZone({
  isDragging,
  parseErrors,
  fileInputRef,
  onFileChange,
  onDrop,
  onDragOver,
  onDragLeave,
  onDownloadTemplate,
}: {
  isDragging: boolean
  parseErrors: string[]
  fileInputRef: React.RefObject<HTMLInputElement | null>
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  onDrop: (e: React.DragEvent) => void
  onDragOver: (e: React.DragEvent) => void
  onDragLeave: () => void
  onDownloadTemplate: () => void
}) {
  return (
    <div className="space-y-3">
      <div
        className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors cursor-pointer ${
          isDragging ? 'border-accent bg-accent/5' : 'border-border hover:border-border-2'
        }`}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={onFileChange}
        />
        <Upload className="w-8 h-8 text-text-muted mx-auto mb-3" />
        <p className="font-semibold text-text text-sm">
          Drop your CSV here, or <span className="text-accent">browse</span>
        </p>
        <p className="text-xs text-text-muted mt-1">.csv files only</p>
      </div>

      {parseErrors.length > 0 && (
        <div className="bg-error/10 border border-error/20 rounded-xl px-4 py-3 space-y-1">
          {parseErrors.map((e, i) => (
            <p key={i} className="text-xs text-error flex items-start gap-2">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              {e}
            </p>
          ))}
        </div>
      )}

      <button
        onClick={(e) => { e.stopPropagation(); onDownloadTemplate() }}
        className="flex items-center gap-1.5 text-xs text-text-muted hover:text-accent transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        Download template CSV
      </button>
    </div>
  )
}

/* ─── Preview table ──────────────────────────────────────────────────────── */

function PreviewTable({
  grouped,
  onRemoveRow,
  onRemoveTeam,
}: {
  grouped: Map<string, ParsedRow[]>
  onRemoveRow: (line: number) => void
  onRemoveTeam: (teamName: string) => void
}) {
  return (
    <div className="space-y-4">
      {Array.from(grouped.entries()).map(([teamName, teamRows]) => (
        <div key={teamName} className="card overflow-hidden">
          {/* Team header */}
          <div className="flex items-center justify-between px-4 py-2.5 bg-surface-2 border-b border-border">
            <span className="font-semibold text-text text-sm">{teamName}</span>
            <div className="flex items-center gap-3">
              <span className="text-xs text-text-muted">{teamRows.length} player{teamRows.length !== 1 ? 's' : ''}</span>
              <button
                onClick={() => onRemoveTeam(teamName)}
                className="text-text-muted hover:text-error transition-colors"
                title="Remove team"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Players */}
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-4 py-2 text-xs text-text-muted font-medium">#</th>
                <th className="text-left px-4 py-2 text-xs text-text-muted font-medium">Player</th>
                <th className="text-left px-4 py-2 text-xs text-text-muted font-medium hidden sm:table-cell">Position</th>
                <th className="w-8" />
              </tr>
            </thead>
            <tbody>
              {teamRows.map((row) => (
                <tr key={row._line} className="border-b border-border last:border-0 hover:bg-surface-2/50 transition-colors">
                  <td className="px-4 py-2 font-mono text-xs text-text-muted">
                    {row.jerseyNumber ?? '—'}
                  </td>
                  <td className="px-4 py-2 text-text">
                    {row.playerName || <span className="text-error text-xs">missing name</span>}
                  </td>
                  <td className="px-4 py-2 text-text-muted hidden sm:table-cell">
                    {row.position ?? '—'}
                  </td>
                  <td className="pr-3">
                    <button
                      onClick={() => onRemoveRow(row._line)}
                      className="text-text-muted hover:text-error transition-colors p-1"
                      title="Remove player"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </div>
  )
}

/* ─── Format guide ───────────────────────────────────────────────────────── */

function FormatGuide({ onDownload }: { onDownload: () => void }) {
  return (
    <div className="card p-4 space-y-3">
      <h3 className="font-semibold text-text text-sm">CSV format</h3>
      <div className="font-mono text-xs bg-bg rounded-lg px-3 py-2 text-text-muted overflow-x-auto whitespace-nowrap">
        team_name,player_name,jersey_number,position<br />
        Chosen Few,Marcus Johnson,23,G<br />
        Chosen Few,DeShawn Williams,14,F<br />
        Young Guns,Jaylen Carter,3,G
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs text-text-muted">
        <div><span className="text-text font-medium">team_name</span> — required</div>
        <div><span className="text-text font-medium">player_name</span> — required</div>
        <div><span className="text-text font-medium">jersey_number</span> — optional</div>
        <div><span className="text-text font-medium">position</span> — optional</div>
      </div>
      <p className="text-xs text-text-muted">
        Column names are flexible — e.g. "team", "player", "#", "pos" all work.
        One row per player; repeat the team name for each player on that team.
      </p>
      <button
        onClick={onDownload}
        className="flex items-center gap-1.5 text-xs text-accent hover:text-accent/80 transition-colors font-medium"
      >
        <Download className="w-3.5 h-3.5" />
        Download template
      </button>
    </div>
  )
}

/* ─── Stat pill ──────────────────────────────────────────────────────────── */

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <p className="font-display text-2xl text-text leading-none">{value}</p>
      <p className="text-xs text-text-muted mt-0.5">{label}</p>
    </div>
  )
}
