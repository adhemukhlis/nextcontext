---
title: Static Shell and PPR
description: Prerender a static shell, stream the rest with Suspense, and decide when to turn on Partial Prefetching
order: 4
updated: 2026-12-22
---

With Cache Components every page uses PPR. Decide per region: static, cached or streamed.

## Rules

- Keep data-free UI outside `<Suspense>` so it lands in the **static shell**.
- Read `params`, `searchParams`, `cookies()`, `headers()` or uncached data only below a `<Suspense>`.
- Add `'use cache'` with `cacheLife` to reusable reads so they prerender instead of streaming.
- Wrap the smallest suspending region; match the skeleton size.
- Always set `partialPrefetching` explicitly; unset behaves like `false` and logs a warning.

## Decision

| Partial Prefetching | When |
| --- | --- |
| `partialPrefetching: true` | New apps, and apps with no link that must prefetch uncached content |
| `partialPrefetching: false` | A link still needs that; cache the content, then switch |
| Plus `<Link prefetch={true}>` | Cached URL-dependent content must be ready before the click |

When on, all links to a route share one prefetched **App Shell**: static and cached output that does not depend on the URL.

## Snippet

```tsx
// app/products/[id]/page.tsx
import { cacheLife } from 'next/cache'
import { Suspense } from 'react'
import { db } from '@/lib/db'

type Props = PageProps<'/products/[id]'>

async function getProduct(id: string) {
	'use cache'
	cacheLife('hours')
	return db.getProduct(id)
}

async function Product({ params }: Props) {
	const { id } = await params
	return <p>{(await getProduct(id)).name}</p>
}

export default function Page(props: Props) {
	return (
		<main>
			<h1>Product</h1>
			<Suspense fallback={<p>Loading…</p>}>
				<Product {...props} />
			</Suspense>
		</main>
	)
}
```

## Gotchas

- In the build output `○` is static, `◐` is a shell plus streaming, and `ƒ` has no shell: add a boundary or a cache.
- `prefetch={true}` can cost one server call per visible link.

## Sources

- [Optimizing the static shell](https://nextjs.org/docs/app/guides/optimizing-the-static-shell)
- [partialPrefetching](https://nextjs.org/docs/app/api-reference/config/next-config-js/partialPrefetching)
- [Optimizing prefetching](https://nextjs.org/docs/app/guides/optimizing-prefetching)
