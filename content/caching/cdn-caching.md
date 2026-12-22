---
title: CDN Caching
description: What a CDN in front of Next.js can cache, what its cache key needs, and how to purge after revalidation
order: 6
updated: 2026-12-22
---

Let Next.js set `Cache-Control`. The CDN follows it, keeps variants apart and is purged on writes.

## Rules

- Do not override `Cache-Control` on pages; change `cacheLife`.
- Keep the query string in the cache key: `_rsc` separates HTML from navigation payloads.
- Forward the `rsc` and `next-router-*` request headers to the origin.
- Purge the CDN yourself after revalidation; `revalidateTag` clears only the Next.js cache.
- Purge inside `after()`, with `{ expire: 0 }`, so the CDN refills from fresh output.

## Decision

| Route | `Cache-Control` | At the CDN |
| --- | --- | --- |
| `○` without a lifetime | `s-maxage=31536000` | One year |
| `○` with `cacheLife('hours')` | `s-maxage=3600, stale-while-revalidate=82800` | One hour, then stale up to a day |
| `◐` or `ƒ` | `private, no-store` and more | Not cached |
| `/_next/static/*` | `max-age=31536000, immutable` | One year |

## Snippet

```ts
// app/api/revalidate/route.ts
import { revalidateTag } from 'next/cache'
import { after } from 'next/server'
import { purgeCdn } from '@/lib/cdn'
import { verifySignature } from '@/lib/webhooks'

export async function POST(request: Request) {
	if (!(await verifySignature(request.headers, await request.text()))) {
		return new Response('Invalid signature', { status: 401 })
	}
	revalidateTag('posts', { expire: 0 })
	after(() => purgeCdn(['/blog'])) // HTML and every _rsc variant
	return new Response(null, { status: 204 })
}
```

## Gotchas

- `revalidateTag` takes effect when the handler ends; an earlier purge lets the CDN store the old page again.
- With `'max'`, the first request after a purge still gets the old page, and the CDN keeps it for a full `s-maxage`.
- A plain CDN does not serve the static shell of a `◐` page; that needs a platform adapter. Make public pages fully static.
- Run `proxy.ts` before the CDN cache, or bypass the cache where it decides access.

## Sources

- [CDN caching](https://nextjs.org/docs/app/guides/cdn-caching)
- [revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag)
- [Self-hosting](https://nextjs.org/docs/app/guides/self-hosting)
