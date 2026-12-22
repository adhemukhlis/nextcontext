---
title: Backend for Frontend
description: Put Next.js in front of other services, forward requests safely, and move slow work out of the request
order: 3
updated: 2026-12-22
---

Next.js can front other services; it is not a job runner or a file store.

## Rules

- Call services from Server Components and Actions; add endpoints only for outside clients.
- Build the upstream URL from fixed parts and validated IDs.
- Send only the headers the service needs; copying all leaks `Cookie`.
- Set a timeout, answer 502 on failure, return only parsed fields.
- Let browsers upload to object storage with a signed URL.

## Decision

| Need | Use |
| --- | --- |
| Forward unchanged | `rewrites()` in `next.config.ts` |
| Add a credential, validate or reshape | Route Handler |
| Work you can afford to lose | `after()` |
| Work that must finish | A jobs table or queue, and a separate worker |
| More time for one request | `maxDuration`, if the host reads it |

## Snippet

```ts
// app/api/orders/[id]/route.ts
import * as v from 'valibot'
import { verifyApiKey } from '@/lib/api-keys'

const Id = v.pipe(v.string(), v.uuid())
const Order = v.object({ id: v.string(), status: v.string() })

export async function GET(request: Request, ctx: RouteContext<'/api/orders/[id]'>) {
	if (!(await verifyApiKey(request.headers))) return new Response(null, { status: 401 })
	const id = v.safeParse(Id, (await ctx.params).id)
	if (!id.success) return new Response(null, { status: 404 })
	try {
		const response = await fetch(`https://orders.internal/v1/orders/${id.output}`, {
			headers: { Authorization: `Bearer ${process.env.ORDERS_TOKEN}` },
			redirect: 'error',
			signal: AbortSignal.timeout(5000),
		})
		if (!response.ok) throw new Error(`Upstream ${response.status}`)
		return Response.json(v.parse(Order, await response.json()))
	} catch {
		return Response.json({ error: 'Upstream failed' }, { status: 502 })
	}
}
```

## Gotchas

- `next start` ignores `maxDuration`.
- Proxy cuts bodies at 10 MB; exclude upload routes.

## Sources

- [Backend for Frontend](https://nextjs.org/docs/app/guides/backend-for-frontend)
- [Background jobs](https://nextjs.org/docs/app/guides/background-jobs)
- [maxDuration](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config/maxDuration)
