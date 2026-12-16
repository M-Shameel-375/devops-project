# lib

The foundation every other layer uses. Code here **can't import** `shared/`, `modules/` or `app/`
(ESLint enforces this), so it stays free of product logic.

## Supabase (`supabase/`)

| File | Runs on | Key | Use it for |
|---|---|---|---|
| `client.ts` | Browser | Publishable | Realtime and reading what row level security allows |
| `server.ts` | Server | Publishable + the member's cookie | Finding out who is signed in |
| `admin.ts` | Server | Service role | Every write, and reads that must skip RLS. **Never import it in browser code** |
| `proxy-session.ts` | Proxy | Publishable | `updateSession`, called by `proxy.ts` on every request to refresh the session cookie |
| `session-cookies.ts` | Both | | "Remember me" (`sv-remember`: 30 days, otherwise the session ends with the browser) and the separate admin session cookie |

`client.ts` and `server.ts` take a scope, `"member"` (default) or `"admin"`, so the admin panel
and the member app keep separate sessions in the same browser.

## Fetching data (`api/`)

| File | Gives you |
|---|---|
| `api-fetch.ts` | `createApiFetch(signInPath)`: a JSON fetcher that sends you to sign in when the session is lost |
| `data-store.ts` | One shared copy of each API result by URL, merged duplicate requests, and a per-tab sessionStorage cache so reloads show the last data at once |
| `use-api-data.ts` | `useApiData(url)` hook, `refreshData()` to reload everything on screen, `errorMessage()` |

Ready-made fetchers:

- `app-api.ts`: `appFetch` for member pages (sign-in page `/login`) and `prefetchApi(url)` to load a page's data before it opens
- `modules/admin/lib/admin-api.ts`: `adminFetch` for the admin panel

`api-client.ts` re-exports the pieces above for older imports.

## Theme (`theme/`)

| File | Holds |
|---|---|
| `themes.ts` | The colour themes (default `ocean`), `applyAppTheme`, and a small boot script that applies the saved theme before the page paints, so it doesn't flash |
| `use-app-theme.ts` | Applies a theme and remembers it on this device |

## Small helpers

| File | Does |
|---|---|
| `utils.ts` | `cn()` to join class names |
| `initials.ts` | `initialsFor(name)` for avatar fallbacks |
| `image-src.ts` | `isLocalImage(src)`: local previews (`blob:`, `data:`) skip Next.js image resizing |
| `hard-navigate.ts` | Loads a page from scratch, so the browser picks up a new session and saved theme |
| `use-now.ts` | The current time, refreshed on an interval, so "5 min ago" labels stay right |
