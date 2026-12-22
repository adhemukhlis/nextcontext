---
title: Work After the Response
description: Run logging, analytics and cache purges with after(), and know when a durable job is needed instead
order: 4
updated: 2026-12-22
---

`after()` runs a callback once the response is sent. It is best effort: no retry, nothing saved.

## Rules

- Use `after()` for side effects the user should not wait for.
- If losing the work would be a bug, such as email or payments, save a job in your database and run it from a worker.
- Call it in Server Actions and Route Handlers, after the write succeeds.
- Catch and log errors inside the callback; nobody else sees them.
- Set cookies and choose the response before `after()`; inside it is too late.

## Decision

| Work | Where |
| --- | --- |
| The result changes the response | `await` it before responding |
| Audit log or analytics that may be lost | `after()` |
| CDN purge after revalidation | `after()` |
| Email, payment, long processing | Saved job plus worker |

## Snippet

```ts
// app/api/orders/route.ts
import { headers } from 'next/headers'
import { after } from 'next/server'
import { track } from '@/lib/analytics'
import { createOrder } from '@/lib/orders'

export async function POST(request: Request) {
	const order = await createOrder(await request.json()) // authenticates and validates
	after(async () => {
		const agent = (await headers()).get('user-agent')
		try {
			await track('order_created', { id: order.id, agent })
		} catch (error) {
			console.error('track failed', error)
		}
	})
	return Response.json({ id: order.id }, { status: 201 })
}
```

## Gotchas

- It also runs when the handler throws or calls `redirect()` or `notFound()`.
- In a Server Component, read `cookies()` and `headers()` before `after()`; inside the callback they throw.
- During render it can run at build time, and twice per request with Partial Prefetching (seen on 16.5.3). Do not count visits there.
- It stops at `maxDuration` or when the server stops; let self-hosted servers drain.

## Sources

- [after](https://nextjs.org/docs/app/api-reference/functions/after)
- [Background jobs](https://nextjs.org/docs/app/guides/background-jobs)
