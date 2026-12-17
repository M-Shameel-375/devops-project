# SkillVerse

SkillVerse is a Next.js peer-learning platform for skill swaps, mentoring, projects, and AI-assisted learning.

## Development

Requires Node.js 20+ and pnpm.

```powershell
corepack enable
corepack prepare pnpm@12.29.0 --activate
pnpm install
Copy-Item .env.example .env.local
pnpm dev
```

Open `http://localhost:3000`.

## Validation

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Run `pnpm test:all` for unit tests, a production build, and Playwright browser tests.

## Docker

```powershell
Copy-Item .env.example .env.local
docker compose up --build
```

The web service is available at `http://localhost:3000` and exposes health data at `/api/health`.

## Documentation

- [Application routes](app/README.md)
- [Automated tests](tests/README.md)
- [Library conventions](lib/README.md)
