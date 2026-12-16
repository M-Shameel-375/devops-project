# Skill Swap (peer-to-peer)

Free skill exchange between members: post skills, find matches, send swap requests, then
learn together in a swap room with chat, sessions and video calls.

The full flow is explained in [docs/skill-swaps.md](../../docs/skill-swaps.md).

Pages are in `app/(platform)/(peer-to-peer)/` and API routes in `app/api/(peer-to-peer)/`.
This module never imports another module; anything mentoring will also need lives in `shared/`.

## components/

| Folder | Screens |
|---|---|
| `cards/` | Pieces shared by every swap card (my skills, explore, matches, swap requests) |
| `skills/` | My Skills list, the post form (numbered steps), skill pickers, post detail |
| `explore/` | Explore feed with filters (a bottom sheet on phones), post cards, quick look at a post |
| `matches/` | Ranked matches with the score breakdown |
| `swaps/` | Received / sent / active / history tabs, the request modal, swap actions with Undo |
| `sessions/` | Next session with a countdown, all sessions, the schedule form and time picker |
| `swap-room/` | The chat thread, the room side panel (plan, sessions, media, saved, review) and the AI panel |
| `people/` | Public profile view and the profile drawer |

## lib/

Shared by the UI and the API routes, so both use the same rules.

| File | Holds |
|---|---|
| `skills.ts` | Post rules and labels: levels, availability, formats, `MAX_LISTINGS_PER_USER` (30) |
| `swaps.ts` | Swap shapes, statuses, actions, `applySwapAction` for instant screen updates |
| `swap-room.ts` | Goals, sessions (`MEETING_LENGTHS`) and review shapes |
| `schemas.ts` | zod schemas for creating and editing posts (a catalog skill, or a new one with a category) |
| `category-visual.ts` | Icon and colour for a category, matched by the words in its name |

## server/

Called only from API routes. Every function here uses the service role client.

| File | Does |
|---|---|
| `skills.ts` | Checks exchange skills are real, active catalog skills |
| `matching.ts` | Live posts, people to hide (blocked, suspended, private), the match score |
| `swap-requests.ts` | Sorts a member's swaps into the four tabs |
| `swap-tracks.ts` | Several swaps between the same two people sharing one chat |
| `swap-room.ts` | Checks the member is in the chat and picks which swap to work on |
| `sessions.ts` | Every session in a member's swaps |
| `conversations.ts`, `chat-list-queries.ts` | Loads a chat only for its two people; the inbox in one query |
| `ai-chat.ts` | Chat context for the AI assistant and posting AI answers |
| `swap-mail.ts` | Emails for requests, accepted swaps, session changes |
| `public-profile.ts` | A member's public portfolio for `/u/[username]` |

## Adding something

- A new rule both sides need → `lib/`
- Database work → `server/`, then call it from a route in `app/api/(peer-to-peer)/`
- A new screen → `components/<area>/`, rendered by a thin page in `app/(platform)/(peer-to-peer)/`
