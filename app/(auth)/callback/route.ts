import { cookies } from 'next/headers'
import { NextResponse, type NextRequest } from 'next/server'

import { createClient } from '@/lib/supabase/server'
import { REMEMBER_COOKIE, rememberCookieOptions } from '@/lib/supabase/session-cookies'
import { withHttpMetrics } from "@/lib/http-metrics";

async function __httpMetrics_GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const requestedNext = searchParams.get('next')
  const next = requestedNext?.startsWith('/') &&
    !requestedNext.startsWith('//') &&
    !requestedNext.startsWith('/\\') &&
    requestedNext !== '/'
    ? requestedNext
    : '/dashboard'

  if (searchParams.get('error_code') === 'user_banned') {
    return NextResponse.redirect(`${origin}/login?error=account_suspended`)
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=oauth_cancelled`)
  }

  // Google sign-in has no checkbox, so it stays signed in like "Remember me".
  const cookieStore = await cookies()
  cookieStore.set(REMEMBER_COOKIE, '1', rememberCookieOptions(true))

  const supabase = await createClient()
  const { error } = await supabase.auth.exchangeCodeForSession(code)

  if (error) {
    const reason = error.code === 'user_banned' ? 'account_suspended' : 'oauth_callback_failed'
    return NextResponse.redirect(`${origin}/login?error=${reason}`)
  }

  const { data: userData, error: userError } = await supabase.auth.getUser()

  if (userError || !userData.user) {
    return NextResponse.redirect(`${origin}/login?error=oauth_callback_failed`)
  }

  return NextResponse.redirect(`${origin}${next}`)
}

export const GET = withHttpMetrics("GET", "/callback", __httpMetrics_GET);
