---
title: Instant Navigation
description: Make every click show UI at once with well-placed boundaries, caching and the instant export
order: 2
updated: 2026-12-22
---

A navigation is instant when static, cached or fallback UI appears on click, before the server answers.

## Rules

- Place `<Suspense>` below the layout both pages share; a boundary above it does not help on a click.
- Cache reads that many users share, and stream the rest.
- Keep titles and navigation outside the boundaries, so the new page is recognizable.
- Fix each blocking-route insight in `next dev`; Cache Components checks every page by default.
- Export `instant = false` only for a segment that may block, as low in the tree as possible.
- Show `useLinkStatus` on links whose target can still block.

## Decision

| The click waits for | Fix |
| --- | --- |
| Shared data | `'use cache'` |
| Per-user or fresh data | `<Suspense>` in the page |
| `params` or `searchParams` | `<Suspense>`, plus `prefetch={true}` on key links |
| A check that must finish first | `instant = false` and a link hint |

## Snippet

```tsx
// components/link-hint.tsx
'use client'
import { useLinkStatus } from 'next/link'

export function LinkHint() {
	const { pending } = useLinkStatus()
	return <span aria-hidden className={pending ? 'hint pending' : 'hint'} />
}
```

```tsx
// app/reports/layout.tsx
import Link from 'next/link'
import { LinkHint } from '@/components/link-hint'

export default function Layout({ children }: LayoutProps<'/reports'>) {
	return (
		<>
			<Link href="/reports/yearly">
				Yearly <LinkHint />
			</Link>
			{children}
		</>
	)
}
```

## Gotchas

- A first visit and a click differ: a root `<Suspense>` covers the first, not the second.
- `useLinkStatus` works only inside a `<Link>`. Give the hint a fixed size and a 100 ms delay.
- `instant = false` hides the insight; it does not change how the page renders.
- `instant` cannot be exported from a `'use client'` file.

## Sources

- [Instant navigation](https://nextjs.org/docs/app/guides/instant-navigation)
- [instant](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config/instant)
- [useLinkStatus](https://nextjs.org/docs/app/api-reference/functions/use-link-status)
