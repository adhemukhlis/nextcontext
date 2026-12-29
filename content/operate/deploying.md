---
title: Deploying
description: Release a checked build to your own server, Docker or Vercel, with an ID on every release
order: 2
updated: 2026-12-29
---

Check, build once, then ship that build to one target.

## Install & Setup

### 1. Add the release workflow

Copy [release.yaml](/assets/release-yaml) to `.github/workflows/`. It runs `lint`, `typecheck` and `build`, and sets `NEXT_DEPLOYMENT_ID` to the commit hash.

> Make its `release` job a required status check on `main`: the build ignores type errors.

### 2. Ship to one target

**Server or VM**: copy `.next/standalone` from the workflow, then run `bun server.js` in it, with `PORT` and the secrets set.

**Docker**: build the image as in [Self-Hosting with Docker](/operate/self-hosting-docker), with the ID at build.

**Vercel**: connect the repository; Vercel runs its own build. Copy [vercel.json](/assets/vercel-json) to the root and replace `sin1` (Singapore) with the region of your database. The default is `iad1` (Washington, D.C.).

## Rules

- Run the Playwright suite against the deployed build before you send traffic.
- Run in the same region as the database.
- Use the same ID on all instances of a release, and keep the overlap of old and new short.
- Confirm the host streams responses and lets `after()` finish on shutdown.
- Prefer a server or Docker. On a platform without a verified adapter, test caching, streaming and Proxy first.
- Avoid `output: 'export'` and the Edge runtime; both drop features.

## Gotchas

- An ID does not route requests: a client that reaches another release reloads and loses its state.
- The ID may hold only letters, digits, `-` and `_`.
- A new ID also empties `'use cache'` entries keyed by build.
- `basePath` is fixed at build. `<Link>` adds it; `next/image` sources and `fetch` calls do not.
- `assetPrefix` does not cover `public/`.

## Sources

- [Deploying](https://nextjs.org/docs/app/getting-started/deploying)
- [Deploying to platforms](https://nextjs.org/docs/app/guides/deploying-to-platforms)
- [Vercel function regions](https://vercel.com/docs/functions/configuring-functions/region)
- [deploymentId](https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId)
- [basePath](https://nextjs.org/docs/app/api-reference/config/next-config-js/basePath)
