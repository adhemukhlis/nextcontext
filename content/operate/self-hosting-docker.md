---
title: Self-Hosting with Docker
description: Build a standalone image with Bun, run it as non-root behind a reverse proxy, and share state across instances
order: 1
updated: 2026-12-22
---

Decides how to package the app and what several instances must share.

## Rules

- Set `output: 'standalone'` and copy `public` and `.next/static` next to `server.js`; it does not include them.
- Run the final stage as a **non-root** user with `HOSTNAME=0.0.0.0` and `PORT` set.
- Put a reverse proxy in front for TLS, rate and payload limits; turn off its buffering so streaming works.
- Stop with `SIGTERM` and leave time for open requests and `after()` to finish.

## Decision

| If you run | You need |
| --- | --- |
| One instance | The default in-memory cache |
| Several instances | One `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` at build, and `cacheHandlers` on shared storage that syncs tags |
| Rolling deploys | A `deploymentId`, so old clients reload instead of breaking |

## Snippet

```dockerfile
# Dockerfile
FROM oven/bun:1-slim AS base
WORKDIR /app

FROM base AS build
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM base
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=bun:bun /app/.next/standalone ./
COPY --from=build --chown=bun:bun /app/.next/static ./.next/static
COPY --from=build --chown=bun:bun /app/public ./public
USER bun
EXPOSE 3000
CMD ["bun", "server.js"]
```

## Gotchas

- The Next.js docs run `server.js` with Node.js. If a Bun runtime bug blocks you, base the last stage on `node:24-slim`.
- `NEXT_PUBLIC_` values are fixed at build; read other variables after `connection()` to reuse one image.
- Standalone output copies `.env` and `.env.production`; keep secrets out of them and inject at runtime.
- Without a shared key, instances fail with "Failed to find Server Action".

## Sources

- [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting)
- [output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)
- [cacheHandlers](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers)
- [deploymentId](https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId)
