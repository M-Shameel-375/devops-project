/**
 * The single source of truth for Skill-Verse colour themes.
 *
 * A theme is only a hue and a chroma. `app/theme/tokens.css` derives every
 * colour in the app from those numbers at fixed lightness steps, so all themes
 * keep the same contrast in light and dark mode.
 */

export interface AppTheme {
  id: string;
  name: string;
  hue: number;
  chroma: { light: number; dark: number };
}

export const DEFAULT_THEME_ID = "ocean";

/** Key in Supabase user metadata that stores a signed-in user's theme. */
export const THEME_METADATA_KEY = "app_theme";

/** Local copy of the signed-in user's theme, so it applies before first paint. */
export const THEME_CACHE_KEY = "sv-app-theme";

/** Skill-Verse has one brand colour, ink-blue. A theme saved earlier, like Emerald, falls back to it. */
export const APP_THEMES: AppTheme[] = [{ id: "ocean", name: "Ocean", hue: 250, chroma: { light: 0.135, dark: 0.11 } }];

export function isAppThemeId(value: unknown): value is string {
  return APP_THEMES.some((theme) => theme.id === value);
}

export function applyAppTheme(id: string | null) {
  const { style } = document.documentElement;
  const theme = APP_THEMES.find((item) => item.id === id);

  if (!theme || theme.id === DEFAULT_THEME_ID) {
    style.removeProperty("--theme-h");
    style.removeProperty("--theme-c-light");
    style.removeProperty("--theme-c-dark");
    return;
  }

  style.setProperty("--theme-h", String(theme.hue));
  style.setProperty("--theme-c-light", String(theme.chroma.light));
  style.setProperty("--theme-c-dark", String(theme.chroma.dark));
}

/** Runs before first paint. It repeats `applyAppTheme` because it cannot import modules. */
export const appThemeBootScript = `(function(){try{
if(localStorage.getItem("sv-reduce-motion")==="1")document.documentElement.classList.add("reduce-motion");
/* The landing intro hides before first paint once it has played in this visit (see landing-provider). */
try{if(sessionStorage.getItem("sv-intro-played"))document.documentElement.dataset.introPlayed="1"}catch(e){}
var t=${JSON.stringify(APP_THEMES)};var id=localStorage.getItem(${JSON.stringify(THEME_CACHE_KEY)});
var f=t.find(function(x){return x.id===id});if(!f||f.id===${JSON.stringify(DEFAULT_THEME_ID)})return;
var s=document.documentElement.style;s.setProperty("--theme-h",String(f.hue));
s.setProperty("--theme-c-light",String(f.chroma.light));s.setProperty("--theme-c-dark",String(f.chroma.dark));
}catch(e){}})();`;
