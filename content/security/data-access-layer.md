---

title: Data Access Layer
description: Centralize data access in server-only modules that authorize every call and return minimal DTOs
order: 1
updated: 2026-12-22
---

All reads and writes go through one server-only layer. This page decides where auth checks live and what data may leave the server.

## Rules

- Keep DB clients and `process.env` reads in a **Data Access Layer** marked `import 'server-only'`.
- Verify the session in every DAL function, then check ownership of the resource, not just login.
- Return DTOs with only the fields the UI needs, never raw rows, from functions and actions.
- Validate `params`, `searchParams`, headers, and action arguments with Valibot, as attacker input.
- Treat Server Actions and Route Handlers as public endpoints; keep them thin over the DAL.
- Use `proxy.ts` and layouts for optimistic redirects only, never as the sole auth check.
- Never put secrets behind `NEXT_PUBLIC_`; those values are inlined into the client bundle.

## Do / Don't

| Do | Don't |
| --- | --- |
| `getPost(id)` checks session and author | Query the DB directly in a page |
| `return { ok: true }` from an action | Return the updated row |
| Re-read the session from cookies | Trust `?isAdmin=true` |
| Mutate in a Server Action | Delete cookies during render |

## Snippet

```ts
// data/posts.ts
import 'server-only'
import * as v from 'valibot'
import { verifySession } from '@/lib/session'
import { db } from '@/lib/db' // your interface over any database

const Id = v.pipe(v.string(), v.uuid())

export async function getPostForEdit(id: unknown) {
	const session = await verifySession()
	const post = await db.findPost(v.parse(Id, id))
	if (!post || post.authorId !== session.userId) throw new Error('Forbidden')
	return {
		id: post.id,
		title: post.title,
		body: post.body,
	}
}
```

## Gotchas

- A page's auth check does not cover actions defined in it; each is reachable by direct POST.
- Layouts skip re-render on navigation, and hiding `children` does not stop nested segments.
- A DTO passed to a Client Component is sent to the browser in full, even fields you do not render.

## Sources

- [Data Security](https://nextjs.org/docs/app/guides/data-security)
- [Authentication](https://nextjs.org/docs/app/guides/authentication)
