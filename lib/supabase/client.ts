import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr'
import type { SupabaseClient } from '@supabase/supabase-js'

import { ADMIN_AUTH_COOKIE, REMEMBER_COOKIE, withSessionLifetime, type SessionScope } from '@/lib/supabase/session-cookies'

function readCookies() {
  if (typeof document === 'undefined') return []

  return parseCookieHeader(document.cookie).map(({ name, value }) => ({ name, value: value ?? '' }))
}

let adminClient: SupabaseClient | null = null

/**
 * The member client is shared by the whole app. The admin panel passes "admin" and gets
 * its own client, with its own session cookie, so the two never sign each other out.
 */
export function createClient(scope: SessionScope = 'member') {
  if (scope === 'admin') {
    if (adminClient) return adminClient

    adminClient = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      isSingleton: false,
      cookieOptions: { name: ADMIN_AUTH_COOKIE },
      auth: { detectSessionInUrl: false },
      cookies: {
        getAll: readCookies,
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) => {
            document.cookie = serializeCookieHeader(name, value, withSessionLifetime(options, false))
          })
        },
      },
    })
    return adminClient
  }

  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: readCookies,
        setAll(cookiesToSet) {
          const remember = readCookies().some(({ name, value }) => name === REMEMBER_COOKIE && value === '1')

          cookiesToSet.forEach(({ name, value, options }) => {
            document.cookie = serializeCookieHeader(name, value, withSessionLifetime(options, remember))
          })
        },
      },
    }
  )
}
