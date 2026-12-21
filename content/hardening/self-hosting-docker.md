---

title: Self-Hosting with Docker
description: Build a standalone image, run it as non-root behind a reverse proxy, and share cache and keys across instances
order: 3
updated: 2026-12-20
---

Docker and `next start` support every feature. This page decides how to package the app and what multiple instances must share.

## Rules

- Set `output: 'standalone'` and copy `public` and `.next/static` into it; `server.js` won't otherwise.
- Run the final stage as a **non-root** user with `HOSTNAME=0.0.0.0` and `PORT` set.
- Put a reverse proxy in front for TLS, rate and payload limits; disable its buffering for streaming.
- Across instances, share `cacheHandler` (ISR) and `cacheHandlers` (`'use cache'`) storage and sync tags.
- Set one `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` at build and a `deploymentId` for rolling deploys.
- Stop with `SIGTERM` and allow a 10 to 30 second drain for requests and `after()`.

## Snippet

```dockerfile
# Dockerfile
FROM node:24-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]
```

## Gotchas

- `NEXT_PUBLIC_` values are inlined at build; read other env vars after `connection()` to reuse one image.
- Standalone output copies `.env` and `.env.production`; keep secrets out of them and inject at runtime.
- Mismatched encryption keys across instances cause "Failed to find Server Action" errors.
- `next/image` uses `sharp`; on glibc Linux, tune its memory allocator or memory can balloon.

## Sources

- [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting)
- [output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)
- [Deploying](https://nextjs.org/docs/app/getting-started/deploying)
- [cacheHandlers](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers)
