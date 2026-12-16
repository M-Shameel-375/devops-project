# app

Routes only: pages, layouts and API route files. Keep them thin; the real work lives in
`modules/` and `shared/`. Folders in brackets, like `(platform)`, group files without changing the URL.

## Page map

### Public

| URL | Folder | Page |
|---|---|---|
| `/` | `(landing)` | Landing page |
| `/features/[module]` | `(features)` | Feature page for Skill Swap, Mentoring, Projects or AI Tutor |
| `/privacy`, `/terms` | `(legal)` | Privacy policy and terms |
| `/u/[username]` | `(public)` | A member's public portfolio, if they turned it on |

### Sign-in

| URL | Folder | Page |
|---|---|---|
| `/login`, `/signup` | `(auth)` | Sign in and sign up |
| `/signup-success` | `(auth)` | "Check your email" after sign-up |
| `/forgot-password`, `/reset-password` | `(auth)` | Password reset |
| `/error` | `(auth)` | Auth error page |
| `/callback`, `/confirm` | `(auth)` | Route handlers for Google sign-in and email links (no page) |
| `/welcome` | `(onboarding)` | Welcome steps after sign-up |

### Member app — `(platform)`

| URL | Page |
|---|---|
| `/dashboard` | Overview, activity chart, next steps |
| `/skills`, `/skills/new`, `/skills/[id]`, `/skills/[id]/edit` | My skill posts |
| `/explore`, `/explore/[id]` | Everyone's live posts, and one post |
| `/matches` | Ranked matches |
| `/swaps` | Received, sent, active and past swaps |
| `/sessions` | All swap sessions |
| `/messages` | Chats and swap rooms |
| `/people/[username]` | A member's profile inside the app |
| `/account`, `/account/profile`, `/account/preferences`, `/account/security`, `/account/support` | Account pages |
| `/call/[id]` | Video call (in `(call)`, outside the app shell so it can use the whole screen) |

Skill Swap pages sit in `(platform)/(peer-to-peer)/`. Mentoring and AI Tutor pages will go in
`(platform)/(mentoring)/` and `(platform)/(ai-tutor)/`.

### Admin — `(admin)/admin`

`/admin`, `/admin/users`, `/admin/users/[id]`, `/admin/users/activity`, `/admin/users/requests`,
`/admin/peer/listings`, `/admin/peer/swaps`, `/admin/peer/sessions`, `/admin/peer/catalog`, `/admin/ai`,
`/admin/safety/reports`, `/admin/safety/chats`, `/admin/administrators`, `/admin/logs`,
`/admin/notifications`, `/admin/account`

See [docs/admin-panel.md](../docs/admin-panel.md).

### Old addresses

`next.config.ts` redirects a few old URLs: `/skill-swap` → `/dashboard`, `/skill-swap/offers` → `/skills`,
`/profile/complete` → `/account/profile`, `/protected` → `/dashboard`.

## API

Every route under `app/api/` is listed in [docs/api.md](../docs/api.md).

## Other files

| File | Holds |
|---|---|
| `layout.tsx` | The root layout: fonts, theme boot script, `ThemeProvider` |
| `globals.css`, `theme/tokens.css` | Tailwind setup and the design tokens |
| `fonts/` | Inter and DM Sans, served locally (display fonts come from `next/font/google`) |
| `icon.svg`, `apple-icon.png` | Browser tab and phone home-screen icons |
| `(platform)/_shell/` | The member app shell: sidebar and bottom tabs (`nav-config.ts`), account menu, global search, notification bell, live updates and online status, the "Return to call" bar |
| `(platform)/loading.tsx` | Loading skeleton while a member page loads |

## Adding a page

1. Put the screen in the right module or `shared/` folder.
2. Add a `page.tsx` here that only loads what it needs and renders that screen.
3. For the member app, add it to `(platform)/_shell/nav-config.ts` if it belongs in the navigation.
