---
title: Self-Hosting with Docker
description: Ship one Bun executable in a distroless image, behind a reverse proxy, with state shared across instances
order: 1
updated: 2026-12-22
---

How to package the app, and what instances must share.

## Rules

- Set `output: 'standalone'` and pack it with `public` and `.next/static` into **one Bun executable**.
- Run it as a **non-root** user on a base without a shell.
- Put a reverse proxy in front for TLS and limits, without buffering, so streaming works.
- Stop with `SIGTERM` and give open requests and `after()` time to finish.

## Decision

| If you run | You need |
| --- | --- |
| One instance | The default in-memory cache |
| Several instances | One `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` at build, and `cacheHandlers` on shared storage that syncs tags |
| Rolling deploys | A `deploymentId`, so old clients reload instead of breaking |

## Snippet

```ts
// entry.ts: starts the packed server
const dir = '/tmp/app'
const [archive] = Bun.embeddedFiles
await new Bun.Archive(await archive.bytes()).extract(dir)
await import(`${dir}/server.js`)
export {}
```

```dockerfile
# Dockerfile
FROM oven/bun:1-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build \
 && tar -czf app.tar.gz -C .next/standalone . -C ../.. public .next/static \
 && bun build --compile --compile-autoload-package-json --outfile server entry.ts app.tar.gz

FROM gcr.io/distroless/cc-debian13:nonroot
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/server /server
CMD ["/server"]
```

## Gotchas

- Next.js documents only `server.js`; it is the fallback.
- Pack `server.js`, never bundle it: the build loads `next` from disk.
- No shell or `curl` inside. A read-only root needs a tmpfs on `/tmp`.
- Standalone output copies `.env` and `.env.production`; keep secrets out of them.

## Sources

- [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting)
- [output](https://nextjs.org/docs/app/api-reference/config/next-config-js/output)
- [Bun bundler](https://bun.com/docs/bundler)
- [cacheHandlers](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers)
- [deploymentId](https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId)
