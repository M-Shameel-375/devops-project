# components

The UI kit. Components here have **no business logic** and can't import `shared/`, `modules/` or
`app/` (ESLint enforces this). If a component needs to load data or know about swaps, it belongs
in a module or in `shared/` instead.

## ui/ — shadcn/ui

Generated with the shadcn CLI (`components.json`: style `radix-vega`, Lucide icons, CSS variables
from `app/globals.css`).

`badge`, `button`, `card`, `checkbox`, `combobox`, `dialog`, `field`, `input`, `input-group`,
`label`, `separator`, `sonner` (toasts), `spinner`, `switch`, `tabs`, `textarea`

Add a new one with:

```bash
pnpm dlx shadcn@latest add <component>
```

Edit generated files only when you need to; keep changes small so later updates stay easy.

## app-ui/ — the app's own building blocks

| File | Gives you |
|---|---|
| `primitives.tsx` | `PageHeader`, `Card`, `CardHeader`, `StatCard`, `Badge`, `StatusBadge`, `Avatar`, `EmptyState`, `RowsSkeleton`, `ErrorNote`, `SegmentedTabs` and more, used by the admin panel and the member app |
| `modal.tsx`, `drawer.tsx`, `sheet.tsx` | Overlays: centred, from the side, from the bottom |
| `confirm-dialog.tsx` | "Are you sure?" for destructive actions |
| `select.tsx` | Styled select |
| `password-change-form.tsx` | The password change form used by members and admins |

## shared/ — small pieces used across pages

Auth page pieces (`auth-alert`, `auth-button`, `auth-heading`, `auth-link`), form fields
(`form-input`, `form-password`, `form-chip-input`, `password-rules`, `search-input`),
branding and art (`brand`, `icons`, `google-icon`, `scribble`, `swap-illustration`),
the theme switch (`theme-toggle`), `motion` helpers, `back-button` and `divider`.

The form fields (`FormInput`, `FormPassword`, `FormChipInput`, `SearchInput`) can be imported
together from `@/components/shared`; import the others from their own file.

## Styling

- Tailwind CSS 4 with design tokens in `app/theme/tokens.css` and `app/globals.css`.
- Use the token variables (for example `text-(--text-subtle)`) instead of fixed colours, so light
  and dark themes and the colour themes in `lib/theme` all work.
