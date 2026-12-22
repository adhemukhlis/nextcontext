---

title: Caching With Cache Components
description: Opt in to caching with 'use cache', set lifetimes with cacheLife, and invalidate by tag
order: 1
updated: 2026-12-22
---

With `cacheComponents: true`, nothing is cached until you opt in. This page decides what to cache and how to invalidate it.

## Rules

- Add **'use cache'** to an async function, component, or file; cached files may export only async functions.
- Give every cache scope a `cacheLife` profile; add `cacheTag` for on-demand invalidation.
- In Server Actions, call `updateTag(tag)` so users see their own write at once.
- In Route Handlers or webhooks, call `revalidateTag(tag, 'max')`; the second argument is required.
- Read `cookies()`, `headers()` or `searchParams` outside the scope; pass values in as arguments.
- Delete `dynamic`, `revalidate`, `fetchCache`, `dynamicParams` and `runtime` segment exports.

## Decision

| If you need | Use |
| --- | --- |
| Same data for all users | `'use cache'` + `cacheLife` |
| Fresh data every request | No cache, wrap in `<Suspense>` |
| Cache that reads cookies itself | `'use cache: private'` |
| Durable store shared by instances | `'use cache: remote'` |

## Snippet

```tsx
// app/lib/posts.ts
import { cacheLife, cacheTag } from 'next/cache'

export async function getPosts() {
	'use cache'
	cacheLife('hours')
	cacheTag('posts')
	const res = await fetch('https://api.example.com/posts')
	return res.json()
}

// app/actions.ts
'use server'
import { updateTag } from 'next/cache'
import { publishPost } from '@/lib/dal' // checks auth and input

export async function publish(formData: FormData) {
	await publishPost(formData.get('id'))
	updateTag('posts')
}
```

## Gotchas

- `fetch` is not cached by default; use a cache scope, not `next.revalidate` or `unstable_cache`.
- Passing an unresolved `params` or `cookies()` promise into a cached function hangs the build.
- The default store is in-memory; serverless instances rarely keep it.

## Sources

- [Caching](https://nextjs.org/docs/app/getting-started/caching)
- [Revalidating](https://nextjs.org/docs/app/getting-started/revalidating)
- [Migrating to Cache Components](https://nextjs.org/docs/app/guides/migrating-to-cache-components)
- [use cache](https://nextjs.org/docs/app/api-reference/directives/use-cache)
