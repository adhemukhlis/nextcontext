---
title: Error Handling
description: Return expected errors, catch bugs with error.tsx or catchError, and handle missing data with notFound
order: 1
updated: 2026-12-22
---

Expected failures are values. Bugs are exceptions; boundaries catch them.

## Rules

- Return validation and business errors from actions; do not throw them.
- Let unexpected errors throw. Place `error.tsx` where the rest of the page is still useful.
- Wrap one risky widget with `catchError` instead of adding a route segment.
- Offer `retry()`, which fetches again. `reset()` only renders again and cannot fix a server error.
- Show your own text, plus `digest` to match the server log.
- Add `global-error.tsx` with `<html>` and `<body>` for root layout failures.

## Decision

| Failure | Use |
| --- | --- |
| Invalid input, no stock | Return value and `useActionState` |
| Record does not exist | `notFound()` and `not-found.tsx` |
| One widget fails | `catchError` boundary |
| A route segment fails | `error.tsx` |
| Event handler fails | `try/catch` and state |

## Snippet

```tsx
// components/widget-boundary.tsx
'use client'
import { catchError, type ErrorInfo } from 'next/error'

function Fallback({ title }: { title: string }, { retry }: ErrorInfo) {
	return (
		<div role="alert">
			<p>{title} could not load.</p>
			<button type="button" onClick={() => retry()}>Try again</button>
		</div>
	)
}

export const WidgetBoundary = catchError(Fallback)
```

```tsx
// app/dashboard/page.tsx
import { Suspense } from 'react'
import { Sales } from '@/components/sales'
import { WidgetBoundary } from '@/components/widget-boundary'

export default function Page() {
	return (
		<WidgetBoundary title="Sales">
			<Suspense fallback={<p>Loading…</p>}>
				<Sales />
			</Suspense>
		</WidgetBoundary>
	)
}
```

## Gotchas

- `error.tsx` does not catch its own segment's `layout.tsx`.
- `notFound()` during streaming keeps status 200 and adds `noindex`. For a real 404, check in `proxy.ts`.
- `try/catch` swallows `notFound()` and `redirect()`; call them outside.

## Sources

- [Error handling](https://nextjs.org/docs/app/getting-started/error-handling)
- [catchError](https://nextjs.org/docs/app/api-reference/functions/catchError)
- [notFound](https://nextjs.org/docs/app/api-reference/functions/not-found)
