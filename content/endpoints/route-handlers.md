---
title: Route Handlers
description: Use route.ts for webhooks, feeds and external clients, validate every input, and keep GET prerendered
order: 1
updated: 2026-12-22
---

Decides when to add an HTTP endpoint and how to keep it safe.

## Rules

- Use a **Route Handler** for webhooks, feeds, files and external clients; use Server Actions for your own UI's mutations.
- Export HTTP verbs from `route.ts`; type the context with `RouteContext<'/path/[id]'>` and await `params`.
- Take the Web `Request` and return `Response.json()`; use `NextRequest` only for `nextUrl` or `cookies`.
- Authenticate the caller, then validate the body with Valibot; every handler is public.
- Keep a `GET` prerendered: no request reads, and slow data in a `'use cache'` helper.
- After a write, call `revalidateTag(tag, 'max')`; `updateTag` works only in Server Actions.

## Do / Don't

| Do | Don't |
| --- | --- |
| Call the data layer from a Server Component | `fetch('/api/...')` from your own server code |
| Put `'use cache'` in a helper function | Put it in the handler body |
| Link with a plain `<a>` | `<Link>` to a handler |

## Snippet

```ts
// app/api/webhooks/posts/route.ts
import * as v from 'valibot'
import { revalidateTag } from 'next/cache'
import { verifySignature } from '@/lib/webhooks'

const Event = v.object({
	id: v.string(),
	type: v.picklist(['post.updated', 'post.deleted']),
})

export async function POST(request: Request) {
	const body = await request.text()
	if (!(await verifySignature(request.headers, body))) {
		return new Response('Invalid signature', { status: 401 })
	}
	const event = v.safeParse(v.pipe(v.string(), v.parseJson(), Event), body)
	if (!event.success) {
		return new Response('Invalid event', { status: 400 })
	}
	revalidateTag(`post-${event.output.id}`, 'max')
	return new Response(null, { status: 204 })
}
```

## Gotchas

- `route.ts` and `page.tsx` cannot share a segment.
- Only `GET` can be prerendered; other verbs run per request.
- Cache Components rejects `dynamic` and `revalidate` exports.

## Sources

- [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [route.js](https://nextjs.org/docs/app/api-reference/file-conventions/route)
- [revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag)
