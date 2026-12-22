---
title: Private and Remote Caches
description: When plain 'use cache' is not enough: a shared store for request-time data, or a per-visitor browser cache
order: 3
updated: 2026-12-22
---

Start with `'use cache'`; switch only for a reason below.

## Rules

- Read cookies outside the cache; pass the value in.
- Use `'use cache: remote'` for slow or rate-limited request-time data that many users share.
- Key remote entries on values with few variants (language, currency), never a user id.
- Use `'use cache: private'` only when data may not be stored on the server, or the cookie read cannot move out.
- When self-hosting, configure a `remote` handler; without one, `remote` is in-memory too.

## Decision

| Property | `'use cache'` | `remote` | `private` |
| --- | --- | --- | --- |
| Stored in | Server memory | Your handler | Browser memory |
| Shared by | All users, one instance | All users and instances | Nobody |
| In the static shell | Yes | Yes | No |
| Reads cookies | No | No | Yes |

## Snippet

```tsx
// app/products/_components/price.tsx
import { cacheLife, cacheTag } from 'next/cache'
import { cookies } from 'next/headers'
import { db } from '@/lib/db'

async function getPrice(id: string, currency: string) {
	'use cache: remote'
	cacheLife('hours')
	cacheTag(`price-${id}`)
	return db.getPrice(id, currency)
}

// Render under <Suspense>
export async function Price({ id }: { id: string }) {
	const currency = (await cookies()).get('currency')?.value ?? 'USD'
	return <p>{await getPrice(id, currency)}</p>
}
```

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	cacheComponents: true,
	cacheHandlers: { remote: require.resolve('./cache-handlers/remote.js') },
}

export default nextConfig
```

## Gotchas

- `private` and `remote` scopes cannot nest in each other.
- A handler must share tag state (`refreshTags`, `updateTags`), or other instances serve old data.
- Skip `remote` if the source answers within 50 ms.

## Sources

- [use cache: remote](https://nextjs.org/docs/app/api-reference/directives/use-cache-remote)
- [use cache: private](https://nextjs.org/docs/app/api-reference/directives/use-cache-private)
- [cacheHandlers](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheHandlers)
