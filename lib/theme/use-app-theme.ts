"use client";

import { useCallback, useSyncExternalStore } from "react";

import { withViewTransition } from "@/components/shared/motion";
import { createClient } from "@/lib/supabase/client";
import {
  applyAppTheme,
  DEFAULT_THEME_ID,
  isAppThemeId,
  THEME_CACHE_KEY,
  THEME_METADATA_KEY,
} from "@/lib/theme/themes";

const CHANGE_EVENT = "sv-app-theme-change";

function readCachedTheme() {
  try {
    const id = window.localStorage.getItem(THEME_CACHE_KEY);
    return isAppThemeId(id) ? id : DEFAULT_THEME_ID;
  } catch {
    return DEFAULT_THEME_ID;
  }
}

/** Applies a theme and remembers it on this device. `null` returns to the default. */
export function setActiveTheme(id: string | null) {
  try {
    if (id && isAppThemeId(id)) window.localStorage.setItem(THEME_CACHE_KEY, id);
    else window.localStorage.removeItem(THEME_CACHE_KEY);
  } catch {
    // Storage can be blocked. The theme still applies for this page view.
  }

  applyAppTheme(isAppThemeId(id) ? id : null);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange);

  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useAppTheme() {
  const themeId = useSyncExternalStore(subscribe, readCachedTheme, () => DEFAULT_THEME_ID);

  /** Changes the theme straight away and saves it to the signed-in account. */
  const selectTheme = useCallback(async (id: string) => {
    const previous = readCachedTheme();
    withViewTransition(() => setActiveTheme(id));

    const { error } = await createClient().auth.updateUser({ data: { [THEME_METADATA_KEY]: id } });

    if (error) {
      withViewTransition(() => setActiveTheme(previous));
      return false;
    }

    return true;
  }, []);

  return { themeId, selectTheme };
}
