# Self-Learning with AI (Part 2)

Not built yet. When work starts, follow the same layout as `modules/peer-to-peer`:

- `components/` screens and pieces used only by this module
- `lib/` types, limits and validation schemas shared by its UI and API routes
- `server/` model calls, prompts and database logic used by its API routes

Pages go in `app/(platform)/(ai-tutor)/` and API routes in `app/api/(ai-tutor)/`.
The model API key is read on the server only.
