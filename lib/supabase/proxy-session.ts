import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

import { ADMIN_AUTH_COOKIE, REMEMBER_COOKIE, withSessionLifetime } from '@/lib/supabase/session-cookies'

const PUBLIC_PATHS = new Set([
  '/',
  '/admin',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/signup-success',
  '/callback',
  '/confirm',
  '/error',
  '/terms',
  '/privacy',
])

const REVOKED_SESSION_CODES = new Set(['session_not_found', 'user_banned', 'user_not_found', 'bad_jwt'])

/**
 * Asking Supabase whether a session is still valid takes a network trip, so a session
 * that passed the check is trusted for a minute. Suspensions are also checked on
 * every API call (see requireUser), so they still apply within seconds.
 */
const SESSION_CHECK_TTL_MS = 60_000
const checkedSessions = new Map<string, number>()

function recentlyChecked(sessionId: string) {
  const at = checkedSessions.get(sessionId)
  return at !== undefined && Date.now() - at < SESSION_CHECK_TTL_MS
}

function rememberChecked(sessionId: string) {
  if (checkedSessions.size > 5000) checkedSessions.clear()
  checkedSessions.set(sessionId, Date.now())
}

export async function updateSession(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith('/auth/')) {
    const url = request.nextUrl.clone()
    url.pathname = url.pathname.slice('/auth'.length)
    return NextResponse.redirect(url)
  }

  let supabaseResponse = NextResponse.next({
    request,
  })

  // With Fluid compute, don't put this client in a global environment
  // variable. Always create a new one on each request.
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          const remember = request.cookies.get(REMEMBER_COOKIE)?.value === '1'

          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, withSessionLifetime(options, remember))
          )
        },
      },
    }
  )

  // Do not run code between createServerClient and
  // supabase.auth.getClaims(). A simple mistake could make it very hard to debug
  // issues with users being randomly logged out.

  // IMPORTANT: If you remove getClaims() and you use server-side rendering
  // with the Supabase client, your users may be randomly logged out.
  const { data } = await supabase.auth.getClaims()
  const signedIn = Boolean(data?.claims)
  const pathname = request.nextUrl.pathname

  // The admin panel has its own session (see ADMIN_AUTH_COOKIE). Keep it fresh on admin
  // pages and admin API calls, without touching the member session.
  if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/admin/')) {
    const adminClient = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      cookieOptions: { name: ADMIN_AUTH_COOKIE },
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          const earlier = supabaseResponse.cookies.getAll()
          supabaseResponse = NextResponse.next({ request })
          earlier.forEach((cookie) => supabaseResponse.cookies.set(cookie))
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, withSessionLifetime(options, false)))
        },
      },
    })
    await adminClient.auth.getClaims()
  }
  const isApiRoute = pathname.startsWith('/api/')
  // Every admin page checks access itself, and shows the admin sign-in when needed.
  // Public portfolio pages (/u/username) are for anyone with the link.
  const isPublicPath = PUBLIC_PATHS.has(pathname) || pathname.startsWith('/admin/') || pathname.startsWith('/u/') || pathname.startsWith('/features/')

  // A redirect must carry any refreshed session cookies with it.
  const redirectTo = (path: string, search = '') => {
    const url = request.nextUrl.clone()
    url.pathname = path
    url.search = search
    const redirect = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie))
    return redirect
  }

  if (!signedIn && !isPublicPath && !isApiRoute) {
    return redirectTo('/login', `?next=${encodeURIComponent(`${pathname}${request.nextUrl.search}`)}`)
  }

  // getClaims only checks the token's signature. Private pages also ask Supabase now and
  // then, so a session ended on another device loses access. Link prefetches skip it.
  const sessionId = typeof data?.claims?.session_id === 'string' ? data.claims.session_id : ''
  const isPrefetch = request.headers.get('next-router-prefetch') === '1'
  if (signedIn && !isPublicPath && !isApiRoute && !isPrefetch && !recentlyChecked(sessionId)) {
    const { error } = await supabase.auth.getUser()

    if (error && REVOKED_SESSION_CODES.has(error.code ?? '')) {
      checkedSessions.delete(sessionId)
      await supabase.auth.signOut({ scope: 'local' })
      return redirectTo('/login', '?notice=session_ended')
    }
    if (!error && sessionId) rememberChecked(sessionId)
  }

  if (signedIn && (pathname === '/' || pathname === '/login' || pathname === '/signup')) {
    return redirectTo('/dashboard')
  }

  // IMPORTANT: You *must* return the supabaseResponse object as it is.
  // If you're creating a new response object with NextResponse.next() make sure to:
  // 1. Pass the request in it, like so:
  //    const myNewResponse = NextResponse.next({ request })
  // 2. Copy over the cookies, like so:
  //    myNewResponse.cookies.setAll(supabaseResponse.cookies.getAll())
  // 3. Change the myNewResponse object to fit your needs, but avoid changing
  //    the cookies!
  // 4. Finally:
  //    return myNewResponse
  // If this is not done, you may be causing the browser and server to go out
  // of sync and terminate the user's session prematurely!

  return supabaseResponse
}
