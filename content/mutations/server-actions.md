---

title: Server Actions
description: Mutate data with Server Functions secured like public POST endpoints
order: 1
updated: 2026-12-21
---

`'use server'` functions replace hand-written mutation APIs for your own UI.

## Rules

- Define actions in a `'use server'` file or inline in a Server Component.
- Pass actions to `<form action={}>` so forms work before hydration.
- Authenticate, **authorize**, and validate inside every action; anyone can POST to it.
- Use `useActionState` for returned state and `pending`; `useFormStatus` in a form child.
- Return expected errors as values, and only the fields the UI needs.
- After writing, call `updateTag`, `revalidatePath`, or `refresh`, then `redirect` (it throws).
- Read data in Server Components, not actions; actions run one at a time.

## Do / Don't

| Do | Don't |
| --- | --- |
| Take an ID, check ownership via session | Trust a record sent by the client |
| Call `redirect` outside `try/catch` | Swallow it in a `catch` |

## Snippet

```ts
// app/posts/actions.ts
'use server'
import * as v from 'valibot'
import { updateTag } from 'next/cache'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'

const Post = v.object({
	title: v.pipe(v.string(), v.minLength(1)),
})

export async function createPost(_prev: unknown, formData: FormData) {
	const session = await auth()
	if (!session?.user)
		return {
			error: 'Sign in first',
		}
	const parsed = v.safeParse(Post, {
		title: formData.get('title'),
	})
	if (!parsed.success)
		return {
			error: 'Title is required',
		}
	await db.createPost({
		...parsed.output,
		authorId: session.user.id,
	})
	updateTag('posts')
	redirect('/posts')
}
```

## Gotchas

- Rendering a form only for signed-in users is not security.
- `updateTag` is action-only; handlers use `revalidateTag(tag, 'max')`.
- With `useActionState`, the first argument is previous state.

## Sources

- [Mutating Data](https://nextjs.org/docs/app/getting-started/mutating-data)
- [Server Actions](https://nextjs.org/docs/app/guides/server-actions)
- [Forms](https://nextjs.org/docs/app/guides/forms)
- [updateTag](https://nextjs.org/docs/app/api-reference/functions/updateTag)
- [redirect](https://nextjs.org/docs/app/api-reference/functions/redirect)
