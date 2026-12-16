# Help requests

Members write to the Skill-Verse team from **Account → Support**, and admins answer them from
**/admin/users/requests**. `support.ts` holds the shapes and labels both sides use.

## Kinds

| Value | Shown as |
|---|---|
| `support` | Help using Skill-Verse |
| `account` | Account or sign-in |
| `safety` | A problem with another member |
| `data_removal` | Delete my data |
| `feedback` | Idea or feedback |

## Statuses

`open` → `in_progress` → `closed` (shown as Open, In progress, Closed).

## The flow

1. **Member sends** `POST /api/me/support` with a kind, a subject (3–120 characters) and a message
   (10–2,000 characters). Limited to **5 requests an hour** per member.
2. **Admin answers** with `PATCH /api/admin/requests/[id]`: a reply, a new status, or both
   (editor level or above).
3. **The member is told** with a `support_update` notification, and sees the answer on the Support page.
4. **The change is logged** in the admin audit log as "Help request answered".

## Files that use it

| Side | File |
|---|---|
| Member page | `shared/account/support-view.tsx` |
| Member API | `app/api/(shared)/me/support/route.ts` |
| Admin page | `modules/admin/components/views/requests-admin-view.tsx` |
| Admin API | `app/api/admin/requests/route.ts`, `app/api/admin/requests/[id]/route.ts` |

Rows are stored in `support_requests`; `SUPPORT_COLUMNS` lists the columns both sides read.
