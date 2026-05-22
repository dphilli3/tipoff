import Link from 'next/link'

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg flex flex-col">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-border bg-bg/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center">
            {/* Plain img — SVGs don't benefit from Next.js optimization */}
            <img src="/brand/tipoff-lockup-dark.svg" alt="Tipoff" className="h-6 w-auto" />
          </Link>
          <Link href="/login" className="btn btn-secondary btn-sm">
            Log in
          </Link>
        </div>
      </header>

      {/* Page content */}
      <main className="flex-1">{children}</main>

      {/* Footer */}
      <footer className="border-t border-border mt-16">
        <div className="max-w-5xl mx-auto px-4 py-6 flex items-center justify-between gap-4 flex-wrap">
          <Link href="/" className="flex items-center gap-2 text-text-muted hover:text-text transition-colors">
            <img src="/brand/tipoff-mark.svg" alt="Tipoff" className="h-5 w-auto" />
            <span className="text-xs">Powered by Tipoff</span>
          </Link>
          <p className="text-xs text-text-muted">
            Run your league from your phone.{' '}
            <Link href="/" className="text-accent hover:underline">
              Get started free →
            </Link>
          </p>
        </div>
      </footer>
    </div>
  )
}
