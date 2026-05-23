import { type NextRequest, NextResponse } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

/**
 * Routes that require authentication.
 * Unauthenticated users are redirected to /login?redirect=<original-path>
 */
const PROTECTED_PREFIXES = [
  '/dashboard',
  '/create',
  '/settings',
  // /scorekeeper is intentionally NOT protected — the token in the URL is the credential.
  // Scorekeepers have no account and need no login.
]

/**
 * Routes only accessible to unauthenticated users.
 * Authenticated users are redirected to /dashboard
 */
const AUTH_ONLY_PATHS = ['/login', '/signup']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Refresh the Supabase session on every request
  const { supabaseResponse, user } = await updateSession(request)

  // Determine if this is a protected route
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  )
  const isAuthOnly = AUTH_ONLY_PATHS.some((path) => pathname.startsWith(path))

  // Redirect unauthenticated users away from protected routes
  if (isProtected && !user) {
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    url.searchParams.set('redirect', pathname)
    return NextResponse.redirect(url)
  }

  // Redirect authenticated users away from auth pages
  if (isAuthOnly && user) {
    const url = request.nextUrl.clone()
    url.pathname = '/dashboard'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths EXCEPT:
     * - _next/static (static files)
     * - _next/image (image optimization)
     * - favicon.ico, manifest.json, robots.txt, sitemap.xml
     * - /icons/* (PWA icons)
     * - /fonts/* (web fonts)
     */
    '/((?!_next/static|_next/image|favicon\\.ico|manifest\\.json|robots\\.txt|sitemap\\.xml|icons/|fonts/).*)',
  ],
}