---
title: Navigation Hooks
description: When Client Components should read the URL or navigate with hooks, and when props or Link are better
order: 3
updated: 2026-12-22
---

Hooks are for interactive leaves. Pages get the URL from props, and most navigation is a `<Link>`.

## Rules

- In a page, read `params` and `searchParams` props, not hooks.
- Navigate with `<Link>`; use `router.push` only from other events, such as a select change.
- Keep filters, tabs and pagination in the URL.
- Wrap components that call `useSearchParams` in `<Suspense>`.
- After a Server Action, use `redirect` or `refresh` from the server, not the router.
- Never pass user input to `router.push`; a `javascript:` URL would run.

## Decision

| Need in a Client Component | Use |
| --- | --- |
| Highlight the active link | `usePathname()` |
| Read the query string | `useSearchParams()` |
| Read a dynamic segment | `useParams()` |
| Active child of a layout | `useSelectedLayoutSegment()` |
| Go back, or navigate after an event | `useRouter()` |

## Snippet

```tsx
// components/sort-select.tsx
'use client'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import type { ChangeEvent } from 'react'

// Render under <Suspense>
export function SortSelect() {
	const router = useRouter()
	const pathname = usePathname()
	const query = useSearchParams()

	function onChange(event: ChangeEvent<HTMLSelectElement>) {
		const next = new URLSearchParams(query)
		next.set('sort', event.target.value)
		router.replace(`${pathname}?${next}`, { scroll: false })
	}

	return (
		<select aria-label="Sort" value={query.get('sort') ?? 'new'} onChange={onChange}>
			<option value="new">Newest</option>
			<option value="price">Price</option>
		</select>
	)
}
```

## Gotchas

- `usePathname` and `useParams` also need `<Suspense>` if a route using them has params without `generateStaticParams`.
- After a rewrite, `usePathname` returns the browser URL, which can differ from the prerendered one.
- Import from `next/navigation`.

## Sources

- [useRouter](https://nextjs.org/docs/app/api-reference/functions/use-router)
- [usePathname](https://nextjs.org/docs/app/api-reference/functions/use-pathname)
- [useSearchParams](https://nextjs.org/docs/app/api-reference/functions/use-search-params)
