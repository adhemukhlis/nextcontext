---
title: Forms
description: Build and validate forms with Server Actions and next/form
order: 2
updated: 2026-12-26
---

Validate on the server; keep user input.

## Rules

- Validate with Valibot in the action; `required` is a hint.
- Return errors and submitted values, never passwords. Pass values to `defaultValue`; React clears the form after an action.
- Send a record's ID in a hidden input, or `bind` it in a Server Component, not in the Client Component.
- Disable the button with `pending`.
- Link errors with `aria-describedby`, in an `aria-live` node.

## Decision

| Need | Use |
| --- | --- |
| Change data | `<form action={serverAction}>` |
| Errors or a result | `useActionState` in a Client Component |
| Shared button | `useFormStatus` in a form child |
| Search in the URL | `<Form action="/search">` from `next/form` |

## Snippet

```ts
// app/signup/actions.ts
'use server'
import { redirect } from 'next/navigation'
import * as v from 'valibot'
import { createUser } from '@/lib/users'

const Signup = v.object({ email: v.pipe(v.string(), v.email('Invalid email')) })

type State = { email?: string; error?: string }
export async function signup(_prev: State, data: FormData): Promise<State> {
	const email = String(data.get('email') ?? '')
	const result = v.safeParse(Signup, { email })
	if (!result.success) return { email, error: result.issues[0].message }
	await createUser(result.output)
	redirect('/welcome')
}
```

```tsx
// app/signup/_components/form.tsx
'use client'
import { useActionState } from 'react'
import { signup } from '@/app/signup/actions'

export function SignupForm() {
	const [state, action, pending] = useActionState(signup, { email: '', error: '' })
	return (
		<form action={action}>
			<input name="email" type="email" aria-label="Email" aria-describedby="error" defaultValue={state.email} />
			<p id="error" aria-live="polite">{state.error}</p>
			<button type="submit" disabled={pending}>Sign up</button>
		</form>
	)
}
```

## Gotchas

- Clients can change these IDs; check ownership.

## Sources

- [Forms](https://nextjs.org/docs/app/guides/forms)
- [Form component](https://nextjs.org/docs/app/api-reference/components/form)
