---
title: Interactivity
description: Add small interactive islands, respond before the server does, load rare UI on demand and avoid hydration flashes
order: 2
updated: 2026-12-22
---

Render on the server, then hydrate only the parts people touch.

## Rules

- Give an island data as props from a Server Component; do not fetch on mount.
- Call Server Actions inside `startTransition`, and show the expected result with `useOptimistic`.
- Name callback props that run in a transition with an `Action` suffix.
- Make the first browser render match the server HTML: no `Date.now()`, `localStorage` or locale formatting.
- Import visible components normally; split only code that is large and rarely opened.

## Decision

| The UI | Use |
| --- | --- |
| Visible on load | A normal import |
| Opened by few, such as chat | `next/dynamic`, opened in a transition |
| Depends on browser state, can wait | `use(browser())` from `react-dom`, in `<Suspense>` |
| Its library reads `window` on import | `next/dynamic` with `ssr: false`, in a Client Component |
| Must be right at first paint, such as a theme | An inline script plus `suppressHydrationWarning` |

## Snippet

```tsx
// app/posts/like-button.tsx
'use client'
import { useOptimistic, useTransition } from 'react'
import { toggleLike } from '@/app/posts/actions'

export function LikeButton({ id, liked }: { id: string; liked: boolean }) {
	const [shown, setShown] = useOptimistic(liked)
	const [, startTransition] = useTransition()

	function onClick() {
		startTransition(async () => {
			setShown(!shown)
			await toggleLike(id, !shown)
		})
	}
	return (
		<button type="button" aria-pressed={shown} onClick={onClick}>
			Like
		</button>
	)
}
```

## Gotchas

- `useOptimistic` falls back to the prop when the transition ends, so the action must call `updateTag` or `refresh`.
- After an `await`, wrap further state updates in `startTransition` again.
- `next/dynamic` called in a Server Component does not split the client code.
- Inline scripts need a nonce or hash under a strict CSP.

## Sources

- [Interactive apps](https://nextjs.org/docs/app/guides/interactive-apps)
- [Lazy loading](https://nextjs.org/docs/app/guides/lazy-loading)
- [Preventing flash](https://nextjs.org/docs/app/guides/preventing-flash-before-hydration)
