# Video calls (Jitsi as a Service)

Shared by skill swaps now, and by mentoring live classes and project group calls in Part 2.

- `call-experience.tsx` loads the call from `/api/calls/[id]`, then shows lobby, call, feedback
- `call-lobby.tsx` camera preview and mic test before joining (released before Jitsi starts)
- `call-room.tsx` the call: Jitsi draws the video, our buttons drive it; chat, goals, notes, people, reactions, whiteboard, shortcuts
- `use-jitsi.ts` loads Jitsi's script, joins the room, turns its events into state
- `jaas.ts` (server) private room names and signed passes
- `call-feedback.tsx` mark the session complete and review the partner
- `use-call-presence.ts` who is in the call per device (Supabase Realtime presence): one device per person, "Join here instead" moves the call
- `use-shared-board.ts` the whiteboard both people draw on, live over Supabase Realtime broadcast (lasts for the call)
- `active-call.ts` remembers the call in the tab, for the "Return to call" bar in the app
- `/api/calls/[id]/ring` rings the partner once you are in: a notification with Join, and a line in the swap chat

Call ids: a session id from `swap_meetings`, or `chat-<conversation id>` for a call started in the swap chat.
Both people of a swap always meet in the same private room.

Environment variables:

- `JAAS_APP_ID` the app id, `vpaas-magic-cookie-...`
- `JAAS_KEY_ID` the API key id, `vpaas-magic-cookie-.../...`
- `JAAS_PRIVATE_KEY` that key's private key, BEGIN and END lines included

Without the key id and private key, calls still join, but without a signed pass.

Not in this module yet: recording (planned for paid mentoring in Part 2).
