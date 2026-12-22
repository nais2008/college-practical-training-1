# Service Desk frontend

This frontend uses Next.js, Bun, MobX for session state, TanStack Query for server state, react-hook-form for forms, loading skeletons, and SCSS modules.

## Local development

```bash
cd front
cp .env.example .env.local
bun install
bun dev
```

Open http://localhost:3000. Browser requests use /api and Next.js proxies them to API_URL.

## Checks

```bash
bun run lint
bun run typecheck
bun run format:check
bun run build
```

## Docker Compose

From the repository root:

```bash
docker compose up --build
```

The frontend is available at http://localhost:3000 and the API at http://localhost:8080.
