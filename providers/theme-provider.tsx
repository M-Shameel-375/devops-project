"use client"

import * as React from "react"
import { ThemeProvider as NextThemesProvider } from "next-themes"

import { createClient } from "@/lib/supabase/client"
import { THEME_METADATA_KEY } from "@/lib/theme/themes"
import { setActiveTheme } from "@/lib/theme/use-app-theme"

/** Signed-in users get the theme saved on their account. Everyone else gets the default. */
function AppThemeSync() {
  React.useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((_event, session) => {
      const saved = session?.user.user_metadata?.[THEME_METADATA_KEY]
      setActiveTheme(typeof saved === "string" ? saved : null)
    })

    return () => data.subscription.unsubscribe()
  }, [])

  return null
}

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props}>
      <AppThemeSync />
      {children}
    </NextThemesProvider>
  )
}
