---
title: Keeping Pages Static
description: Lock a route's static output with ensureStatic, and prerender known URLs while the rest fill in on demand
order: 5
updated: 2026-12-22
---

One `cookies()` call adds per-request work to a static page. `ensureStatic` blocks it.

## Rules

- Export `ensureStatic = 'navigation'` on pages that are the same for everyone.
- Return the popular URLs from `generateStaticParams`; others are generated on first visit and stored.
- Await `params` under `<Suspense>`, so unlisted URLs show the App Shell at once.
- Cache every read with `'use cache'` and a profile longer than `seconds`.
- Set it on a layout to cover a whole section; children may be stricter, never weaker.

## Decision

| Value | Must be static |
| --- | --- |
| Not set | Nothing; the route may stream |
| `'shell'` | What a default `<Link>` prefetches |
| `'prefetch'` | Also what `<Link prefetch={true}>` loads |
| `'navigation'` | The complete page; the build fails otherwise |

## Snippet

```tsx
// app/guides/[id]/page.tsx
import { Suspense } from 'react'
import { getGuide, getPopularIds } from '@/lib/guides' // both use 'use cache'

export const ensureStatic = 'navigation'

export async function generateStaticParams() {
	return (await getPopularIds()).map((id) => ({ id }))
}

type Props = PageProps<'/guides/[id]'>

async function Guide({ params }: Props) {
	const { id } = await params
	return <article>{(await getGuide(id)).content}</article>
}

export default function Page(props: Props) {
	return (
		<Suspense fallback={<p>Loading…</p>}>
			<Guide {...props} />
		</Suspense>
	)
}
```

## Gotchas

- `'navigation'` makes the first visit to an unlisted URL wait for the full page instead of showing the fallback.
- `'shell'` and `'prefetch'` need `partialPrefetching` and add no build check.
- Under `'navigation'`, `<Suspense>` does not excuse request data; read it in a Client Component.
- To trace a failure, run `next build --debug-prerender`.

## Sources

- [Keeping pages static](https://nextjs.org/docs/app/guides/keeping-pages-static)
- [ensureStatic](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config/ensureStatic)
- [ISR with Cache Components](https://nextjs.org/docs/app/guides/incremental-static-regeneration-cache-components)
