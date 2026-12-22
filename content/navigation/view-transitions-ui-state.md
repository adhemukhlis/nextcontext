---
title: View Transitions and UI State
description: Animate navigations with React ViewTransition, and decide what state survives when a page is hidden
order: 5
updated: 2026-12-22
---

Next.js hides the last pages instead of unmounting them. Decide what may survive, and animate only what explains the change.

## Rules

- Morph one shared element with the same `name` on both pages; keep names unique per page.
- Set `default="none"` with an explicit `share`, `enter` or `exit`, so unrelated updates do not animate.
- Put page animations in `page.tsx`; layouts stay mounted.
- Turn animations off under `prefers-reduced-motion`.
- Keep drafts, filters and scroll. Close menus and dialogs in a `useLayoutEffect` cleanup.
- Key user-specific forms by user id, and log out with a full page load.

## Decision

| State | On return |
| --- | --- |
| Draft, filter, accordion | Keep |
| Menu, popover, edit dialog | Reset on hide |
| Submitted form | Reset in the submit handler |
| Must survive a reload | Put it in the URL |

## Snippet

```tsx
// components/product-image.tsx
import Image from 'next/image'
import { ViewTransition } from 'react'

// Render in the list and on the detail page
export function ProductImage({ id, src }: { id: string; src: string }) {
	return (
		<ViewTransition name={`product-${id}`} share="morph" default="none">
			<Image src={src} alt="" width={400} height={300} />
		</ViewTransition>
	)
}
```

```css
/* app/globals.css */
@media (prefers-reduced-motion: reduce) {
	::view-transition-group(*),
	::view-transition-old(*),
	::view-transition-new(*) {
		animation: none !important;
	}
}
```

## Gotchas

- Browser Back and Forward do not animate.
- No morph happens if the target shows a fallback first; prefetch or cache it.
- Only the last 3 pages are kept.
- Hidden pages stay in the DOM: use `useId` for ids, and expect tests to find duplicates.

## Sources

- [View transitions](https://nextjs.org/docs/app/guides/view-transitions)
- [Preserving UI state](https://nextjs.org/docs/app/guides/preserving-ui-state)
