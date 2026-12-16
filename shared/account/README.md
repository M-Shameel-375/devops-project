# Account

The member's own account pages (profile, preferences, security, support), the welcome steps,
and the portfolio. Pages are in `app/(platform)/account/` and `app/(onboarding)/welcome/`;
API routes in `app/api/(shared)/me/`.

## Screens

| File | Page |
|---|---|
| `account-views.tsx` | Re-exports the account pages below |
| `profile-view.tsx`, `account-fields.tsx` | Profile: name, photo, headline, bio, city, username |
| `portfolio-editor.tsx`, `portfolio-entries.tsx`, `portfolio-links.tsx` | Banner, links to work, projects, and the public page at `/u/[username]`. Changes save as you make them |
| `preferences-view.tsx`, `preferences-cards.tsx` | Visibility, notifications, time zone, and chat settings kept on this device (wallpaper, who sees `@ai` answers) |
| `security-view.tsx`, `security-cards.tsx` | Password change, a short safety check with what to fix |
| `devices-card.tsx`, `devices.ts` | Every device signed in to the account, with sign out for each |
| `support-view.tsx` | Write to the Skill-Verse team and see their answers (answers also arrive as notifications) |
| `welcome-view.tsx` | The welcome steps after sign-up, with a live profile strength score |

## Rules

| File | Rule |
|---|---|
| `completeness.ts` | Profile strength from 5 checks: name (2+ characters), photo, headline, bio (20+ characters), city. Below 60% the app nudges the member to finish it |
| `username.ts` | 3 to 30 characters, `a-z`, `0-9` and `_` only; can change once every 7 days. The database checks the same rule |
| `portfolio.ts` | Up to 8 links, 12 projects and 6 tags per project. Links name themselves from the site ("GitHub") unless given a label |
| `schemas.ts` | zod schemas for the profile and preferences forms |

## Where the data goes

- Profile and preferences are saved through `/api/me/profile` and `/api/me/preferences`.
- Photos go through UploadThing (`shared/uploads`); banners go to Supabase Storage with a one-time link.
- Device sign-out runs as the member, so the database only shows or removes their own sessions.
