---
title: Request APIs
description: How cookies, headers, searchParams, params, io, connection and draftMode affect the static shell and caches
order: 3
updated: 2026-12-22
---

Request reads leave the static shell. Read late, in the smallest component.

## Rules

- Await request APIs in a child under `<Suspense>`, never at the top of a page or layout.
- Pass plain values into cached functions.
- Treat cookies, headers and `searchParams` as untrusted input; validate them.
- Set or delete cookies only in Server Functions and Route Handlers.
- Call `await io()` before `Date.now()`, `Math.random()` or a synchronous database driver.
- Prefer `io()` to `connection()`; it also works in cached code.

## Decision

| API | In the static shell | Inside `'use cache'` |
| --- | --- | --- |
| `cookies()`, `headers()` | No | Error; pass the value in |
| `searchParams` | No | Pass the value in |
| `params` | Only values from `generateStaticParams` | Pass the value in |
| `io()` | No | Resolves at once |
| `connection()` | No | Error |
| `draftMode()` | Yes, `isEnabled` is false | `isEnabled` only |

## Snippet

```tsx
// app/offers/page.tsx
import { io } from 'next/cache'
import { cookies } from 'next/headers'
import { Suspense } from 'react'
import * as v from 'valibot'
import { getOffer } from '@/lib/offers'

const Region = v.fallback(v.picklist(['eu', 'us']), 'us')

async function Offer() {
	const region = v.parse(Region, (await cookies()).get('region')?.value)
	const offer = await getOffer(region) // 'use cache'
	await io()
	const hours = Math.ceil((offer.endsAt - Date.now()) / 3_600_000)
	return <p>{offer.title}: {hours} h left</p>
}

export default function Page() {
	return (
		<Suspense fallback={<p>Loading offer…</p>}>
			<Offer />
		</Suspense>
	)
}
```

## Gotchas

- `Date.now()` after `await cookies()` can pass the build yet error in `next dev`; keep the `io()`.
- An uncached `fetch` needs no `io()`.
- `useSearchParams` needs a `<Suspense>` above it.

## Sources

- [cookies](https://nextjs.org/docs/app/api-reference/functions/cookies)
- [io](https://nextjs.org/docs/app/api-reference/functions/io)
- [connection](https://nextjs.org/docs/app/api-reference/functions/connection)
- [draftMode](https://nextjs.org/docs/app/api-reference/functions/draft-mode)
