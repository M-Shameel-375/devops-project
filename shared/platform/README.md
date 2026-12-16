# Platform

Small pieces about Skill-Verse as a whole, used by the landing page, the auth pages and the app shell.

## Files

| File | Holds |
|---|---|
| `modules.ts` | The four parts of Skill-Verse (`swap`, `mentor`, `projects`, `ai`) with the titles and descriptions shown on the landing and auth pages |
| `shell-chrome.tsx` | Lets a page talk to the app shell: `useImmersiveOnPhones(true)` hides the shell's bars on phones (an open chat does this, like messaging apps), and `useShellTitle()` reads the top bar's title so a page doesn't repeat it |
| `display-prefs.ts` | "Reduce motion" for this device: `useReduceMotion()` and `setReduceMotion(on)` |

## Reduce motion

The setting is saved on the device (`sv-reduce-motion` in localStorage) and switched in
Account → Preferences. When it's on:

- a class on `<html>`, set before the page paints, calms CSS animations, and
- the app shell's `MotionConfig` calms Motion animations.

## Changing the module text

Edit `modules` in `modules.ts`. The landing page and the auth side panel both read from it, so they
stay in step. The feature pages at `/features/[module]` have their own longer content in
`app/(features)/features/feature-content.ts`.
