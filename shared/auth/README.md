# Auth

Sign-in checks, rate limits, the signed-in user, and the sign-up / sign-in forms. Used by every
module. Pages are in `app/(auth)/` and API routes in `app/api/(shared)/auth/`.

## Server helpers

| File | Gives you |
|---|---|
| `user-auth.ts` | `requireUser()` for API routes: returns the user, or a `401` (signed out) / `403` (suspended) response to send back. `getAppUser()` for the app shell |
| `rate-limit.ts` | `allowAuthRequest(key, limit, seconds)`, shared across server instances through the database, and `allowInMemory(...)` for frequent actions like chat |
| `messages.ts` | Friendly wording for Supabase Auth errors |

### Using `requireUser` in a route

```ts
const user = await requireUser();
if (user instanceof NextResponse) return user;
// user.id and user.email are safe to use here
```

`requireUser` checks the session token locally where it can, so most API calls skip a trip to the
auth server. Suspensions are cached for 30 seconds, so a suspension applies within that time.

### Rate limit keys in use

| Shared (database) | In memory (per server) |
|---|---|
| `login`, `account-check`, `user-password`, `admin-password`, `admin-email`, `swap-request`, `new-skill`, `report`, `support`, `chat-upload`, `ai-ask`, `ai-notes` | `chat`, `chat-actions`, `banner-upload`, `username-check` |

If the database check fails, `allowAuthRequest` falls back to the in-memory limit instead of
letting everything through.

## Browser helpers

| File | Gives you |
|---|---|
| `app-user-context.tsx` | `useAppUser()` for the signed-in member's details in any client component |
| `safe-next-path.ts` | `safeNextPath(path)`: only same-site paths are allowed as "go back to" targets after sign-in |
| `schemas.ts` | zod schemas for sign up, sign in, forgot and reset password |
| `types.ts` | The auth screens and their titles |

## Password rules

From `schemas.ts`: at least 8 characters, with an uppercase letter, a number and a special character.

## Forms (`components/`)

`login-form`, `signup-form`, `forgotpassword-form`, `reset-password`, `verify-link`, plus the shared
layout (`auth-layout`, `auth-aside`, `aside-panels`, `auth-tabs`) and `auth-flow-context`, which lets
the form and the side panel share state (the new password being typed, and where a reset link was sent).

## Sign-in protection

- 5 wrong passwords lock the account for 15 minutes; a completed password reset lifts the lock.
- A wrong sign-in says "Incorrect email or password", never which one was wrong.
  The admin sign-in page keeps its errors generic too.
- The account check used by sign-up is rate limited, to slow down anyone probing for emails.
- Suspended accounts can't sign in, and their API calls get `403`.
