---
title: Docker Behind a CDN
description: Ship the product catalog as a standalone Bun image, let a CDN cache its static pages, and purge them when a price changes
order: 9
updated: 2026-12-22
builds-on: cached-listing
---

One container serves the catalog from [Cached Listing With Tags](/guides/cached-listing), and a CDN answers most visits to its product pages. The example uses Cloudflare; another CDN changes one file.

## Applies

- [Self-Hosting with Docker](/operate/self-hosting-docker): standalone output, non-root user
- [CDN Caching](/caching/cdn-caching): what may be cached, and when to purge
- [Work After the Response](/mutations/after): the purge runs in `after()`
- [Deploying](/operate/deploying): every release has an ID

## Steps

### 1. Build a standalone server

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	output: 'standalone',
	cacheComponents: true,
	partialPrefetching: true,
}

export default nextConfig
```

### 2. Report health

```ts
// src/app/api/health/route.ts
export function GET() {
	return new Response('ok')
}
```

### 3. Write the image

The `public` folder must exist, even if it is empty. The build needs no secrets, so none end up in a layer.

```dockerfile
# Dockerfile
FROM oven/bun:1-slim AS base
WORKDIR /app

FROM base AS build
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
ARG NEXT_DEPLOYMENT_ID
ENV NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID
RUN bun --bun next build

FROM base
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build --chown=bun:bun /app/.next/standalone ./
COPY --from=build --chown=bun:bun /app/.next/static ./.next/static
COPY --from=build --chown=bun:bun /app/public ./public
USER bun
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD ["bun", "-e", "if (!(await fetch('http://127.0.0.1:3000/api/health')).ok) process.exit(1)"]
CMD ["bun", "server.js"]
```

```txt
# .dockerignore
.git
.next
node_modules
.env*
```

### 4. Run it

Publish the port on the loopback address only; the CDN reaches it through a tunnel or a TLS proxy, so nobody can go around the cache. The grace period lets open requests and `after()` finish.

```yaml
# compose.yaml
services:
  app:
    build:
      context: .
      args:
        NEXT_DEPLOYMENT_ID: ${RELEASE:?set RELEASE to the commit hash}
    image: catalog:${RELEASE}
    env_file: .env.production.local # CATALOG_TOKEN, CDN_HOST, CDN_ZONE, CDN_TOKEN
    ports: ['127.0.0.1:3000:3000']
    restart: unless-stopped
    stop_grace_period: 30s
```

```bash
export RELEASE=$(git rev-parse HEAD) # every compose command needs it
docker compose up --build --detach --wait
```

### 5. Set up the CDN

Cloudflare does not cache HTML by default. Add a cache rule for the host: eligible for cache, use the origin's `Cache-Control`, bypass without one, and keep the full query string in the key. Exclude `/api/`, because the static health route also allows caching. Product pages are then cached for a day; `/products` sends `no-store` and stays uncached.

### 6. Purge after a write

A prefix covers the page and its `_rsc` variants for client navigation.

```ts
// src/lib/cdn.ts
import 'server-only'

export async function purgeCdn(paths: string[]) {
	const { CDN_HOST, CDN_ZONE, CDN_TOKEN } = process.env
	const response = await fetch(`https://api.cloudflare.com/client/v4/zones/${CDN_ZONE}/purge_cache`, {
		method: 'POST',
		headers: { authorization: `Bearer ${CDN_TOKEN}`, 'content-type': 'application/json' },
		body: JSON.stringify({ prefixes: paths.map((path) => `${CDN_HOST}${path}`) }),
	})
	if (!response.ok) throw new Error(`CDN purge failed: ${response.status}`)
}
```

Replace the route from the catalog guide. `{ expire: 0 }` matters: with `'max'`, the CDN would store the old page again.

```ts
// src/app/api/products/[slug]/route.ts
import { createHash, timingSafeEqual } from 'node:crypto'
import { revalidateTag } from 'next/cache'
import { after } from 'next/server'
import * as v from 'valibot'
import { purgeCdn } from '@/lib/cdn'
import { setPrice } from '@/lib/products'

const Input = v.object({ price: v.pipe(v.number(), v.minValue(0)) })
const hash = (value: string) => createHash('sha256').update(value).digest()

function isAuthorized(request: Request): boolean {
	const token = process.env.CATALOG_TOKEN
	return !!token && timingSafeEqual(hash(request.headers.get('authorization') ?? ''), hash(`Bearer ${token}`))
}

export async function PATCH(request: Request, { params }: RouteContext<'/api/products/[slug]'>) {
	if (!isAuthorized(request)) return new Response(null, { status: 401 })
	const input = v.safeParse(Input, await request.json().catch(() => null))
	if (!input.success) return new Response(null, { status: 400 })
	const { slug } = await params
	if (!(await setPrice(slug, input.output.price))) return new Response(null, { status: 404 })
	revalidateTag(`product-${slug}`, { expire: 0 })
	revalidateTag('products', { expire: 0 })
	after(() => purgeCdn([`/products/${slug}`]))
	return new Response(null, { status: 204 })
}
```

## Check

- `docker compose ps` shows the container as healthy, and it runs as `bun`.
- The second request for `/products/oak-chair` is a CDN hit; `/products` never is.
- After a `PATCH`, the next visit through the CDN shows the new price.

## Before production

- Purge the whole host after each release: cached HTML points to scripts of the old build.
- A new container starts with the pages built into its image. Build after the data changed, or keep the cache in shared storage with `cacheHandlers`, which several instances need anyway.

## Sources

- [Self-Hosting](https://nextjs.org/docs/app/guides/self-hosting)
- [CDN caching](https://nextjs.org/docs/app/guides/cdn-caching)
- [Cloudflare purge by prefix](https://developers.cloudflare.com/cache/how-to/purge-cache/purge_by_prefix/)
