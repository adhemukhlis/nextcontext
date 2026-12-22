---
title: Revalidation After Writes
description: Choose updateTag, revalidateTag, revalidatePath or refresh after a mutation
order: 3
updated: 2026-12-22
---

After a write, invalidate the data by tag, not by path.

## Rules

- In a Server Action, call `updateTag` so users see their own change.
- In Route Handlers, such as webhooks, call `revalidateTag(tag, 'max')`; use `{ expire: 0 }` if old data must vanish now.
- If the changed data is not cached, call `refresh()`.
- Use `revalidatePath` only if tags are unknown.
- Invalidate after the write succeeds and before `redirect`, which throws.
- Authenticate webhooks; validate their input.

## Decision

| API | Works in | Next read | Open page updates |
| --- | --- | --- | --- |
| `updateTag(tag)` | Actions | Waits for fresh data | Yes |
| `revalidateTag(tag, 'max')` | Actions, handlers | Stale, then fresh | No |
| `revalidateTag(tag, { expire: 0 })` | Actions, handlers | Waits for fresh data | From actions |
| `revalidatePath(path)` | Actions, handlers | Waits for fresh data | From actions |
| `refresh()` | Actions | Cached data stays | Yes, uncached parts |

## Snippet

```ts
// app/api/cms/route.ts
import { revalidateTag } from 'next/cache'
import * as v from 'valibot'
import { isSignedByCms } from '@/lib/cms'

const Event = v.object({ postId: v.string() })

export async function POST(request: Request) {
	const body = await request.text()
	if (!(await isSignedByCms(request.headers, body))) return new Response(null, { status: 401 })
	const event = v.safeParse(Event, JSON.parse(body))
	if (!event.success) return new Response(null, { status: 400 })
	revalidateTag(`post-${event.output.postId}`, 'max')
	return new Response(null, { status: 204 })
}
```

## Gotchas

- `revalidatePath('/posts/[id]')` does nothing without `'page'` or `'layout'`; `/posts/1` needs no type.
- With a type, include route groups: `/(shop)/posts/[id]`.
- `updateTag` and `refresh` throw in Route Handlers.

## Sources

- [Revalidating](https://nextjs.org/docs/app/getting-started/revalidating)
- [revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag)
- [revalidatePath](https://nextjs.org/docs/app/api-reference/functions/revalidatePath)
- [refresh](https://nextjs.org/docs/app/api-reference/functions/refresh)
