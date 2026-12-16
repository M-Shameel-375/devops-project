# Notifications

In-app notifications: the bell in the top bar. Email is separate (see `shared/email`).

## Sending one

```ts
import { notify } from "@/shared/notifications/notify";

await notify([
  { userId: room.otherId, type: "review_received", title: "You got a new review", body: `${name} rated your teaching 5 out of 5.`, link: `/messages?room=${room.conversationId}` },
]);
```

- `notify` takes a list, so one call can notify several people.
- Members who turned in-app notifications off in Preferences (`inapp_notifications = false`) are skipped.
- A failure is logged and **never throws**, so the action that caused it still succeeds.
- It runs on the server only (it uses the service role client).

## Types

| Area | Types |
|---|---|
| Swaps | `swap_request`, `swap_accepted`, `swap_rejected`, `swap_cancelled`, `swap_paused`, `swap_resumed`, `swap_restart`, `new_match` |
| Sessions and calls | `session_proposed`, `session_update`, `review_received`, `call_started` |
| Chat | `chat_message`, `chat_locked` |
| Moderation | `listing_removed`, `listing_restored`, `report_update`, `admin_warning` |
| Help | `support_update` |

Adding a type: add it to `NotificationType` in `notify.ts`, and make sure the database allows the
new value in the `notifications.type` check.

## How they reach the member

1. `notify` inserts rows into `notifications`.
2. `app/(platform)/_shell/live-updates.tsx` listens on the `notifications:<user id>` Realtime channel
   for new rows and updates the bell straight away.
3. `GET /api/me/notifications` lists them; `PATCH` marks them read.

Every notification has a `link`, so clicking it opens the right page.
