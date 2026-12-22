---
title: Cache Lifetimes and Tags
description: Pick one cacheLife profile per scope and name tags so a write can invalidate exactly what it changed
order: 2
updated: 2026-12-22
---

The lifetime decides when data refreshes by itself; tags decide what a write refreshes at once.

## Rules

- Call `cacheLife` once in every `'use cache'` scope, in the function itself, not in a shared helper.
- Pick a preset by how often the data changes. Add a named profile in `next.config.ts` only when none fits.
- Tag a collection `posts` and one item `post-<id>`; tag an item read with its own id.
- Tag after the read when the tag comes from the data.
- After a write, invalidate both the item and every list that shows it.

## Decision

| Profile | Client reuses for | Refreshes after | Expires after |
| --- | --- | --- | --- |
| `seconds` | 30 s | 1 s | 1 min |
| `minutes` | 5 min | 1 min | 1 h |
| `hours` | 5 min | 1 h | 1 day |
| `days` | 5 min | 1 day | 1 week |
| `weeks` | 5 min | 1 week | 30 days |
| `max` | 5 min | 30 days | 1 year |

Refresh runs in the background while the old value is served. After expiry, the next request waits.

## Snippet

```ts
// lib/posts.ts
import { cacheLife, cacheTag } from 'next/cache'
import { db } from '@/lib/db'

export async function getPost(id: string) {
	'use cache'
	cacheTag(`post-${id}`)
	const post = await db.getPost(id)
	if (!post) {
		cacheLife('minutes') // may be published soon
		return null
	}
	cacheLife('days')
	return post
}
```

## Gotchas

- `seconds` is too short to prerender: it streams, so it needs `<Suspense>`.
- An outer scope without `cacheLife` takes the shorter lifetimes of the scopes inside it; a nested `seconds` fails the build.
- An explicit outer `cacheLife` wins, so inner data can be served older than its own profile.
- Tags are case-sensitive. Those over 256 characters, or past the 128th in one call, are dropped with a warning.

## Sources

- [cacheLife](https://nextjs.org/docs/app/api-reference/functions/cacheLife)
- [cacheTag](https://nextjs.org/docs/app/api-reference/functions/cacheTag)
