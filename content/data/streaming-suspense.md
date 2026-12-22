---
title: Streaming and Suspense
description: Where to place Suspense boundaries, when loading.tsx is enough, and what streaming does to status codes
order: 2
updated: 2026-12-22
---

Each `<Suspense>` is one unit of loading: its fallback ships in the shell, its content streams when ready.

## Rules

- Give independent slow regions sibling boundaries; content sharing one boundary appears together.
- Nest boundaries only when the inner part makes no sense before the outer one.
- Keep the main heading and hero image outside every boundary; they decide LCP.
- Size the fallback like the final content to avoid layout shift. Use `null` only for invisible work.
- Put `error.tsx` or an error boundary near regions that may fail; the rest of the page stays.

## Decision

| Situation | Use |
| --- | --- |
| Some UI needs no data | `<Suspense>` around each slow part |
| Nothing is useful before the data | `loading.tsx` |
| The layout itself reads request data | `<Suspense>` inside the layout |
| The data can be reused | `'use cache'`, no boundary |

## Snippet

```tsx
// app/products/[id]/page.tsx
import { Suspense } from 'react'
import { Details, Related, Reviews } from '@/components/product'
import { ListSkeleton, TextSkeleton } from '@/components/skeletons'

export default function Page({ params }: PageProps<'/products/[id]'>) {
	const id = params.then((p) => p.id)
	return (
		<main>
			<h1>Product</h1>
			<Suspense fallback={<TextSkeleton />}>
				<Details id={id} />
				<Suspense fallback={<ListSkeleton />}>
					<Reviews id={id} />
				</Suspense>
			</Suspense>
			<Suspense fallback={<ListSkeleton />}>
				<Related id={id} />
			</Suspense>
		</main>
	)
}
```

## Gotchas

- The shell commits status 200. A later `notFound()` only adds `noindex`, and `redirect()` runs in the browser.
- A high `loading.tsx` satisfies the build but hides missing boundaries behind a full-page skeleton.
- Proxies may buffer the stream; for nginx send `X-Accel-Buffering: no`.

## Sources

- [Streaming](https://nextjs.org/docs/app/guides/streaming)
- [loading.js](https://nextjs.org/docs/app/api-reference/file-conventions/loading)
