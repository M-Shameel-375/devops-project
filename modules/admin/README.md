# Admin panel

Screens, rules and server logic for `/admin`. How the panel works for admins (access levels,
moderation actions, audit log) is in [docs/admin-panel.md](../../docs/admin-panel.md).

Pages are in `app/(admin)/admin/` and API routes in `app/api/admin/`. Admin code may use any
module, because it moderates them, but never imports routes.

## components/

| Path | Holds |
|---|---|
| `admin-login.tsx` | Admin sign-in. Errors stay generic so the page doesn't reveal who has an account |
| `shell/` | Admin layout, navigation (`nav-config.ts`), notifications, refresh button, export menu |
| `views/` | One file per page: overview, users, user detail and quick view, trust tab, activity, requests, listings, swaps, sessions, catalog, AI, reports, conversations, administrators, audit, account |
| `admin-data.ts` | Loaders for the activity and notifications pages |
| `types.ts` | Row shapes for the user directory |

## lib/

| File | Holds |
|---|---|
| `permissions.ts` | Access levels (`root`, `editor`, `viewer`), `hasAccess`, the rules for acting on another account, and every audit action with its label |
| `api-types.ts`, `moderation.ts` | Shapes the admin API sends to the screens |
| `admin-api.ts` | `adminFetch` and `useAdminData`: the shared fetch helpers from `lib/api`, set up so a lost session goes back to the admin sign-in |
| `export.ts`, `export-columns.ts` | Turns table rows into CSV, Excel, PDF or JSON in the browser |

## server/

| File | Does |
|---|---|
| `admin-auth.ts` | `requireAdmin(level)` for every admin route, root admin from `ROOT_ADMIN_EMAIL`, optional MFA, ending a user's sessions |
| `admin-log.ts` | Writes an audit log entry; returns false if it couldn't be saved so the route can warn |
| `moderation.ts` | Names for member ids ("Removed account" when missing), duplicate name checks and slugs for catalog skills and categories |
| `reports.ts` | Turns report rows into what the Reports page shows |

The access level is stored in the user's `app_metadata`, which members can't edit themselves.

## Adding an admin page

1. Add a view in `components/views/`.
2. Add a thin page in `app/(admin)/admin/` that renders it.
3. Add one line to `NAV_SECTIONS` in `components/shell/nav-config.ts`.
4. Add API routes in `app/api/admin/` that start with `requireAdmin("viewer" | "editor" | "root")`.
5. If the page changes anything, add an entry to `AUDIT_ACTIONS` and log it with `admin-log.ts`.
