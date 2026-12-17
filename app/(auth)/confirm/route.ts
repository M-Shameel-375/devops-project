import { type EmailOtpType } from '@supabase/supabase-js'
import { redirect } from 'next/navigation'
import { type NextRequest } from 'next/server'

import { createClient } from '@/lib/supabase/server'
import { withHttpMetrics } from "@/lib/http-metrics";

async function __httpMetrics_GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const token_hash = searchParams.get('token_hash')
  const code = searchParams.get('code')
  const type = searchParams.get('type') as EmailOtpType | null
  const _next = searchParams.get('next')
  const next = _next?.startsWith('/') && !_next.startsWith('//') && !_next.startsWith('/\\')
    ? _next
    : '/dashboard'

  const supabase = await createClient()

  // Used when the Supabase email template links here with a token.
  if (token_hash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })

    if (error) redirect('/error')
    redirect(type === 'recovery' ? '/reset-password?recovery=1' : next)
  }

  // Used by the default Supabase email template.
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)

    // Supabase has already confirmed the email by this point. The exchange only
    // fails when the link is opened in a different browser, so ask them to sign in.
    if (error) redirect('/login?notice=verify_signin')
    redirect(next)
  }

  redirect('/error')
}

export const GET = withHttpMetrics("GET", "/confirm", __httpMetrics_GET);
