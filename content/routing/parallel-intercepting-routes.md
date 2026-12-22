---
title: Parallel and Intercepting Routes
description: Use slots for independent panes and URL-backed modals, with the default files they need
order: 3
updated: 2026-12-22
---

A slot (`@name`) is an extra page in the same layout. An intercepting folder shows a route inside the current page.

## Rules

- Use slots when panes navigate, load or fail on their own; otherwise use plain components.
- Give every slot a `default.tsx`, returning `null` or calling `notFound()`.
- Build a modal from two routes: the full page, and an intercepting copy in a slot.
- Share the content component between both, and keep it a Server Component.
- Close the modal with `router.back()`.
- Authorize inside each slot's page.

## Decision

| Folder | Intercepts a route |
| --- | --- |
| `(.)photo` | On the same level |
| `(..)photo` | One level up |
| `(..)(..)photo` | Two levels up |
| `(...)photo` | From `app/` |

Count URL segments, not folders: `@slot` and `(group)` do not count.

## Snippet

```tsx
// app/layout.tsx
import type { ReactNode } from 'react'

export default function Layout({ children, modal }: { children: ReactNode; modal: ReactNode }) {
	return (
		<html lang="en">
			<body>
				{children}
				{modal}
			</body>
		</html>
	)
}
```

```tsx
// app/@modal/(.)photo/[id]/page.tsx
import { Suspense } from 'react'
import { Modal } from '@/components/modal' // client: <dialog>, router.back()
import { Photo } from '@/components/photo'

export default function Page({ params }: PageProps<'/photo/[id]'>) {
	return (
		<Modal>
			<Suspense fallback={<p>Loading…</p>}>
				<Photo id={params.then((p) => p.id)} />
			</Suspense>
		</Modal>
	)
}
```

## Gotchas

- An open modal stays open when a link leads elsewhere. Add `@modal/page.tsx` (for `/`) and `@modal/[...rest]/page.tsx`, both returning `null`.
- A layout that picks `admin` or `user` still renders both slots and sends both to the browser.
- A reload skips interception and shows the full page.

## Sources

- [Parallel Routes](https://nextjs.org/docs/app/api-reference/file-conventions/parallel-routes)
- [Intercepting Routes](https://nextjs.org/docs/app/api-reference/file-conventions/intercepting-routes)
