# Member activity log

A record of important things a member did with their account, for admins to review on
**/admin/users/activity** and on each member's page. It's separate from the admin audit log,
which records what admins did.

## Recording an event

```ts
import { recordActivity } from "@/shared/activity/user-activity";

await recordActivity(user.id, "Account", "Updated profile", "Updated profile details.");
```

Arguments: the member's id, a category, a short event name, and one line of detail.
It writes to `user_activity_logs` with the service role client, and never throws: a failure is
only logged, so the member's action still succeeds.

## Categories

`Account`, `Skills`, `Swaps`, `Security`

## What's recorded today

| Category | Event | Recorded in |
|---|---|---|
| Account | Signed up | `app/api/(shared)/auth/signup` |
| Account | Updated profile | `app/api/(shared)/me/profile` |
| Account | Updated profile photo | `app/api/(shared)/me/profile` |
| Account | Updated portfolio (and whether the public page is on) | `app/api/(shared)/me/portfolio` |
| Security | Failed sign-in | `app/api/(shared)/auth/login` |
| Security | Signed out a device | `app/api/(shared)/me/sessions` |

`Skills` and `Swaps` exist as categories but nothing records them yet. Good candidates: creating or
archiving a skill post, sending, accepting or cancelling a swap.

## Rules

- Record **what** happened, not private content. Never put passwords, message text or AI questions in the detail.
- Keep the event name short and in the past tense, like the ones above, so the admin list reads cleanly.
- Admins read the log through `GET /api/admin/activity` and `GET /api/admin/users/[id]/activity`.
