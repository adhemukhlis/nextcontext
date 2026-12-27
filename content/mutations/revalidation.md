---
title: Revalidation After Writes
description: Choose updateTag, revalidateTag, revalidatePath or refresh after a mutation
order: 3
updated: 2026-12-27
---

Invalidate by tag after a write, not by path.

## Rules

- In a Server Action, call `updateTag` so visitors see their own change.
- In Route Handlers, call `revalidateTag(tag, 'max')`; use `{ expire: 0 }` if old data must vanish now.
- For uncached data, call `refresh()`.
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

const Event = v.pipe(v.string(), v.parseJson(), v.object({ postId: v.string() }))

export async function POST(request: Request) {
	const body = await request.text()
	if (!(await isSignedByCms(request.headers, body))) return new Response(null, { status: 401 })
	const event = v.safeParse(Event, body)
	if (!event.success) return new Response(null, { status: 400 })
	revalidateTag(`post-${event.output.postId}`, 'max')
	return new Response(null, { status: 204 })
}
```

## Gotchas

- A pattern needs a type and its route groups: `revalidatePath('/(shop)/posts/[id]', 'page')`. `/posts/1` needs neither.
- With `partialPrefetching`, that call breaks pages that read `params` outside `<Suspense>`: 500 on 16.5.3. Use tags.

## Sources

- [Revalidating](https://nextjs.org/docs/app/getting-started/revalidating)
- [revalidateTag](https://nextjs.org/docs/app/api-reference/functions/revalidateTag)
- [revalidatePath](https://nextjs.org/docs/app/api-reference/functions/revalidatePath)
- [refresh](https://nextjs.org/docs/app/api-reference/functions/refresh)
