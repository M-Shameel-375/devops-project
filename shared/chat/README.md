# Chat kit

The chat used by skill swaps today, and by mentoring in Part 2. Swap-specific parts (the swap
room, AI panel, swap actions) live in `modules/peer-to-peer/components/swap-room/`.

## Files

| File | Holds |
|---|---|
| `chat.ts` | Message shapes and limits, shared by the API routes and the UI |
| `chat-inbox.tsx` | One live Realtime connection for every chat, shared by the whole app |
| `chat-parts.tsx` | Re-exports the building blocks in `parts/` |
| `chat-prefs.ts` | Per-device settings: unsent drafts, pinned and muted chats, wallpaper, `@ai` visibility |
| `image-viewer.tsx` | Photos open over the chat with arrows between them |
| `parts/composer.tsx` | The message box |
| `parts/message-bubble.tsx` | A message with its ticks: one when sent, two when delivered, two coloured when read |
| `parts/message-content.tsx` | Turns web addresses into links that open safely in a new tab |
| `parts/bubble-menu.tsx` | The message menu; on phones it opens on a long press |
| `parts/message-types.ts` | A message on screen, including its sending state until the server answers |
| `parts/report-form.tsx` | Reporting a person or one message to the admin team |

## Limits

From `chat.ts`:

| Limit | Value |
|---|---|
| Message length | 2,000 characters |
| Messages per page | 30 |
| Edit a message | within 15 minutes |
| Delete for everyone | within 48 hours |
| Pinned messages per chat | 3 |
| Messages selected at once | 100 |
| Chat photo size | 5 MB (PNG, JPG, WebP or GIF) |
| Reactions | 👍 ❤️ 😂 😮 🙏 🎉 |

From `chat-prefs.ts`: up to 5 chats pinned to the top of the inbox.

## How sending works

1. The composer shows the message straight away with a "sending" state, and broadcasts it to
   the other person's screen over Realtime without waiting for the database.
2. The message is saved in one trip with the `send_chat_message` database function
   (`security definer`), which checks the sender is in the chat and that it's open.
3. If that function isn't available, it falls back to `POST /api/chat/[id]/messages`, which does
   the same checks on the server (blocked, paused, swap ended) with a limit of 40 messages a minute.
4. Receipts (delivered, read) come back through Realtime.

Before sending, the app checks the tab is still signed in to the same account; if another tab
switched accounts, it reloads instead of sending as the wrong person.

Photos are shrunk in the browser, then uploaded to Supabase Storage with a one-time link from
`POST /api/chat/[id]/upload`. Only links from our own storage are accepted in messages
(`UPLOAD_URL` in `chat.ts`).

See also [docs/skill-swaps.md](../../docs/skill-swaps.md#5-chat).
