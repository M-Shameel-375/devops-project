# Swap room

The `/messages` page: the chat inbox, one chat thread, and the room side panel (plan, sessions,
media, saved messages, review), plus the AI panel. It's the largest part of the module, so its
pieces are split into `thread/` and `room/`.

## Top level

| File | Holds |
|---|---|
| `messages-view.tsx` | The page: inbox on the left, the open chat on the right. Pinning and muting chats are kept on this device. On phones an open chat hides the app's bars (`useImmersiveOnPhones`) |
| `chat-thread.tsx` | One chat: messages, the room panel and the AI panel together |
| `room-panel.tsx` | The side panel; each tab is a file in `room/` |
| `use-swap-room.ts` | Loads the plan, sessions and reviews of one swap and keeps them live (`room:<swap id>` channel) |
| `ai-panel.tsx`, `ai-parts.tsx`, `use-chat-ai.ts` | The private AI panel for this chat and the AI's own avatar |

## thread/ — the conversation

| File | Holds |
|---|---|
| `thread-header.tsx` | Who you're talking to, and the call, AI, plan and menu buttons |
| `header-menu.tsx` | The ⋯ menu; on phones it also holds buttons that don't fit |
| `swap-tracks-bar.tsx` | Switches between swaps when two people run several in one chat |
| `message-list.tsx` | The messages; two from the same person within a few minutes sit together |
| `thread-bars.tsx` | The bar shown instead of the header while selecting messages |
| `thread-dialogs.tsx` | Message info (sent, delivered, read times) and other dialogs |
| `side-panel-frame.tsx` | The frame the room and AI panels open in |
| `use-chat-live.ts` | Live updates for the open chat: new and edited messages, read receipts, reactions, shared AI answers, typing (shown for 4 seconds) |
| `use-message-actions.ts` | Send (database function first, API as fallback), edit, delete, react, pin, star, photo upload |
| `use-chat-scroll.ts` | Loads older messages when you scroll near the top, keeps your place |
| `use-search-and-select.ts` | Search inside the chat, and selecting several messages |
| `use-ai-in-chat.ts` | `@ai` questions typed in the message box |
| `use-side-panel.ts` | Which side panel is open |
| `thread-utils.ts` | Merges chat messages with your private `@ai` exchanges, in time order |

## room/ — the side panel

| File | Tab |
|---|---|
| `room-tabs.tsx` | The tab bar |
| `plan-tab.tsx` | Goals each person will teach, ticked off as they go |
| `sessions-tab.tsx`, `schedule-form.tsx` | Sessions for this swap and the form to propose one |
| `media-tab.tsx` | Photos, links and code shared in the chat |
| `saved-tab.tsx` | Pinned messages (for both of you) and starred ones (just for you) |
| `review-tab.tsx` | Rate your partner after a session (opened from the chat menu) |
| `room-shared.tsx` | Pieces the tabs share |

Goals, sessions and the review belong to **one swap**; media and saved messages belong to the
**whole chat**, which can hold several swaps between the same two people.

See [docs/skill-swaps.md](../../../../docs/skill-swaps.md) for the flow and
[shared/chat/README.md](../../../../shared/chat/README.md) for the chat kit these files build on.
