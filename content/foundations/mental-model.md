---
title: Mental Model
description: Static and dynamic are decided per component, not per route; know when each part of a page runs
order: 3
updated: 2026-12-22
---

A route is not static or dynamic. Each component is, and one response carries both.

## Rules

- Ask of every component: does it need the request, or data that must be fresh? If not, it belongs in the **static shell**.
- Treat uncached async work as request-time work. Nothing is cached until you write `'use cache'`.
- Give each async read one of two answers: cache it, or put it under `<Suspense>` and stream it.
- Read request data as deep in the tree as possible; everything above it can prerender.
- Render on the server by default, and send JavaScript only for interaction.

## Decision

| Component | Runs at | Arrives in |
| --- | --- | --- |
| Pure, sync or module-scope work | Build | Static shell |
| `'use cache'` without request input | Build, then on revalidation | Static shell |
| Uncached fetch or query | Every request | Stream |
| `cookies()`, `headers()`, `searchParams`, unknown `params` | Every request | Stream |
| `Date.now()`, `Math.random()` after `await io()` | Every request | Stream |

On a client navigation, output arrives in stages: the prefetched **App Shell** (no URL data), an optional per-link prefetch, then the navigation itself.

## Snippet

```tsx
// app/page.tsx
import { cacheLife } from 'next/cache'
import { cookies } from 'next/headers'
import { Suspense } from 'react'
import { getPosts } from '@/lib/posts'

async function Posts() {
	'use cache'
	cacheLife('hours')
	return <p>{(await getPosts()).length} posts</p>
}

async function Theme() {
	return <p>{(await cookies()).get('theme')?.value ?? 'light'}</p>
}

export default function Page() {
	return (
		<main>
			<h1>Blog</h1>
			<Posts />
			<Suspense fallback={<p>…</p>}>
				<Theme />
			</Suspense>
		</main>
	)
}
```

## Gotchas

- `<Suspense>` does not make a component dynamic; synchronous work inside it still prerenders.
- A very short `cacheLife` keeps the result out of the shell.

## Sources

- [Rendering philosophy](https://nextjs.org/docs/app/guides/rendering-philosophy)
- [Caching](https://nextjs.org/docs/app/getting-started/caching)
- [Glossary](https://nextjs.org/docs/app/glossary)
