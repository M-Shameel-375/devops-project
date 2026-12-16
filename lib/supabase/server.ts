import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

import { ADMIN_AUTH_COOKIE, REMEMBER_COOKIE, withSessionLifetime, type SessionScope } from '@/lib/supabase/session-cookies'

/**
 * If using Fluid compute: Don't put this client in a global variable. Always create a new client within each
 * function when using it.
 *
 * The "admin" scope reads and writes the separate admin panel session. It always ends with the browser.
 */
export async function createClient(scope: SessionScope = 'member') {
  const cookieStore = await cookies()
  const admin = scope === 'admin'

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      ...(admin ? { cookieOptions: { name: ADMIN_AUTH_COOKIE } } : {}),
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          const remember = !admin && cookieStore.get(REMEMBER_COOKIE)?.value === '1'

          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, withSessionLifetime(options, remember))
            )
          } catch {
            // Server Components cannot mutate the request cookie store.
          }
        },
      },
    }
  )
}
