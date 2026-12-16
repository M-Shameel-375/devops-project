# Automated tests

Two kinds of tests check the app so nobody has to click through every page by hand.

| | Unit tests | Browser tests |
|---|---|---|
| Tool | Vitest | Playwright (a real Chromium) |
| Checks | The rules in our code: AI guard, swaps, chat merging, validation, admin access, CSV safety, the page data store, rate limits | The running app: every page, sign-in, API protection, skills, a full swap with live chat, the admin panel |
| Needs | Nothing | A production build, and test accounts for the signed-in parts |
| Time | About 5 seconds | About 1–3 minutes |
| Folder | `tests/unit` | `tests/e2e` |

## Running them

```bash
pnpm test              # unit tests
pnpm build             # needed once before browser tests, and after code changes
pnpm test:e2e          # browser tests (starts the app on port 3100 by itself)
pnpm test:e2e:ui       # the same, in a window where you can watch each step
pnpm test:all          # everything: unit tests, build, browser tests
```

When a browser test fails, open the report with a screenshot and a step-by-step trace:

```bash
npx playwright show-report tests/e2e/.report
```

## Test accounts (once)

The signed-in tests skip themselves until these exist.

1. Sign up two **test-only** members on the site (for example `member.test@…` and `partner.test@…`), finish the welcome steps, and set a username for each.
2. Have an admin account you can use for tests.
3. Copy `.env.test.example` to `.env.test.local` and fill it in. That file is never committed.

The tests use the real database, so they tidy up after themselves: posts they make are removed, and the test swap is cancelled. Chat messages between the two test accounts stay, marked with `e2e-…`.

## What is covered

**Unit tests (126)**
- `ai-guard`: the @ai tag, questions blocked before the AI (rule-breaking, whole websites, homework), answers checked after (HTML pages, long code, length)
- `swaps`: accept, decline, ignore, withdraw and cancel move cards to the right tab, without changing the original
- `chat`: database rows to messages, deleted and AI messages, list previews, merging without duplicates, ticks never going back, reactions, pins (newest first, three at most), private AI answers placed in time order
- `accounts-and-skills`: username rules and the weekly change limit, profile completeness, post strength, plan progress, time labels, initials
- `admin`: access levels, who may act on whom, CSV export (formula injection blocked, quoting)
- `validation`: password rules, sign-up and sign-in forms, skill post rules
- `data-store`: shared cache, one request per page, preload freshness, saved data only for the same account, admin data never saved, clearing on sign-out
- `rate-limit`: limits, the time window, separate counts per person

**Browser tests**
- Public (47, no account): every public page loads without errors; every private page sends visitors to sign in and back; sign-in errors; sign-up button stays off for weak passwords; every member and admin API refuses visitors; security headers
- Member: every page opens with no crash, no server error and no error screen; menu navigation; instant reload; every member API answers; members can't use admin APIs; skill posts (create, hide, show, remove, duplicates, bad data); preferences
- Two members: send a request, the partner accepts it on the page, chat messages arrive live both ways and survive a reload, cancelling closes the chat
- Admin: every admin page and API, the admin session kept separate, CSV export download

## Adding a test

Copy a nearby test and change it. Every test follows the same shape: **set up → do the action → check the result**. Put rules in `tests/unit/<area>.test.ts`, and anything that needs the browser in `tests/e2e/<public|member|admin>/`.

## Troubleshooting failures

- Run the failing unit file directly with Vitest before running the full suite.
- For a browser failure, open the Playwright report and trace first; the screenshot usually shows
	whether the failure is navigation, data or layout.
- Confirm the test process is using the intended `.env.test.local` project before changing test
	code. The browser suite uses real database data.
- Remove stale test accounts or test posts only when the test cleanup did not complete. Do not use
	production accounts for browser tests.
- Rebuild with `pnpm build` after application changes before rerunning `pnpm test:e2e`.

When adding coverage for a bug, keep the test focused on the behavior that failed and include the
edge case that originally exposed it. Update the counts in this document only when the suite's
actual coverage changes.
