# Email

Sends app emails through Resend. Which mails exist, the senders and the environment variables
are explained in [docs/email.md](../../docs/email.md).

All files here run **on the server only**, because they read `RESEND_API_KEY`.

## Files

| File | Holds |
|---|---|
| `send-email.ts` | `sendEmail` (never throws, returns `false` on failure), the three senders, `appUrl` for links, `emailSetup` for the admin status check |
| `email-layout.ts` | The shared HTML and plain-text layout every mail uses |
| `member-mail.ts` | Loads recipients (email, first name, time zone, email choice), sends a batch, formats times in each reader's time zone |
| `account-mail.ts` | Password changed, account suspended or restored, a message from the team |

Swap and session mails live with the module that sends them:
`modules/peer-to-peer/server/swap-mail.ts`.

## Mail kinds

| Kind | Sender | Respects the member's "email updates" setting? |
|---|---|---|
| `activity` | updates | Yes |
| `security` | security | No, always sent |
| `team` | team | No, always sent |

Each kind gets its own footer explaining why the member received it.

## Adding a mail

1. Write a function that builds a `MemberMail` (`userId`, `kind`, `subject`, and
   `content(recipient)`, which can greet the reader by name) and sends it with `mailMembers([...])`.
2. Use `formatForRecipient` for any date, so it shows in the reader's time zone.
3. Call it from the API route inside Next's `after(() => ...)`, once the action has succeeded,
   so the member gets their response without waiting for the mail. See `app/api/(peer-to-peer)/swaps/[id]/route.ts`.
4. Add a test in `tests/unit/email.test.ts`.
5. List it in [docs/email.md](../../docs/email.md).
