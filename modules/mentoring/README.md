# Paid Mentoring & Collaborative Projects (Part 2)

Not built yet. When work starts, follow the same layout as `modules/peer-to-peer`:

- `components/` screens and pieces used only by this module
- `lib/` types, limits and validation schemas shared by its UI and API routes
- `server/` database and business logic used by its API routes

Pages go in `app/(platform)/(mentoring)/` and API routes in `app/api/(mentoring)/`.
Anything another module also needs (chat, video calls, payments, trust score) belongs in `shared/`.
