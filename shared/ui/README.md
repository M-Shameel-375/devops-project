# Shared UI parts

Page building blocks for the **member app**, used by every module. The admin panel uses
`components/app-ui/primitives.tsx` instead.

Unlike `components/`, these parts know how the app shell behaves on phones (for example, the page
title isn't repeated when the top bar already shows it), which is why they live in `shared/`.

## page-parts.tsx

| Part | Use it for |
|---|---|
| `PageTitle` | The page title with an optional line above, a description and actions. On phones the description hides and buttons shrink; `phoneActions={false}` hides them when the page offers them elsewhere |
| `Panel` | A white card with an optional title row and link |
| `StatTile` | One number with what it means and an icon, optionally a link |
| `SkillTile` | A soft square with a skill's short name, like "Ps" or "CSS" |
| `Chip` | A small rounded label (`brand`, `neutral`, `success`) |
| `FilterBar` | The filter row: one line on wide screens; can stick to the top |
| `FilterTabs` | Tabs for switching a list's filter |
| `RatingText` | Star rating with the number of sessions |
| `Card`, `CardHeader`, `StatCard` | Simple cards for account and dashboard pages |

## bottom-sheet.tsx

| Part | Use it for |
|---|---|
| `BottomSheet` | A panel that slides up from the bottom on phones. It's drawn at the end of the page, so a parent with blur or transforms can't trap it |
| `ChoiceRow` | A group of tappable choices inside a sheet |
| `PillButton` | Small rounded buttons for phone filter rows |

Explore and Matches use these for their phone filters, and the chat uses `BottomSheet` for its dialogs on phones.

## Rules

- Use the colour tokens (`--text-subtle`, `--brand` and so on) so light, dark and colour themes work.
- Keep these parts free of data loading; pass the data in as props.
- If only one module uses a part, keep it in that module's `components/` instead.
