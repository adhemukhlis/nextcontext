---
title: Deploying
description: Choose where to run the app, tag every release with a deployment ID, and set base paths at build time
order: 2
updated: 2026-12-26
---

One `next start` process runs every feature. Everything else is about speed and scale.

## Rules

- Prefer a long-running server or container; move to an adapter only for its platform.
- Run the server in the same region as the database, because one page can wait for several queries.
- Set `NEXT_DEPLOYMENT_ID` to the commit hash at build, the same on all instances.
- Roll out so that old and new instances overlap as briefly as possible.
- Confirm the host streams responses and lets `after()` finish on shutdown.
- Run the Playwright suite against the deployed build before you send traffic.

## Decision

| Target or option | When |
| --- | --- |
| Docker or a VM | The default; every feature works |
| Verified adapter (Bun, Vercel) | You want that platform; it passes the Next.js test suite |
| Other integrations | Only after testing caching, streaming and Proxy there |
| `basePath` | The app lives under a sub-path, such as `/docs` |
| `assetPrefix` | `_next/static` is served from another domain |

## Snippet

```yaml
# .github/workflows/deploy.yaml
on:
  push:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    env:
      NEXT_DEPLOYMENT_ID: ${{ github.sha }}
    steps:
      - uses: actions/checkout@v6
      - uses: oven-sh/setup-bun@v2
      - run: bun install --frozen-lockfile
      - run: bun run build
      # then ship this one build to every instance
```

On Vercel, set the region in `vercel.json`, here Singapore:

```json
{
	"$schema": "https://openapi.vercel.sh/vercel.json",
	"regions": ["sin1"]
}
```

## Gotchas

- New Vercel projects run in Washington, D.C. (`iad1`) until you set `regions`.
- An ID does not route requests: a client that reaches another release reloads the page and loses its state.
- The ID may hold only letters, digits, `-` and `_`.
- A new ID also empties `'use cache'` entries keyed by build.
- `basePath` is fixed at build. `<Link>` adds it; `next/image` sources and `fetch` calls do not.
- `assetPrefix` does not cover `public/`.
- Avoid `output: 'export'` and the Edge runtime; both drop features.

## Sources

- [Deploying](https://nextjs.org/docs/app/getting-started/deploying)
- [Deploying to platforms](https://nextjs.org/docs/app/guides/deploying-to-platforms)
- [Vercel function regions](https://vercel.com/docs/functions/configuring-functions/region)
- [deploymentId](https://nextjs.org/docs/app/api-reference/config/next-config-js/deploymentId)
- [basePath](https://nextjs.org/docs/app/api-reference/config/next-config-js/basePath)
