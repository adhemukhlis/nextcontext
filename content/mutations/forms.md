---
title: Forms
description: Build forms with Server Actions, useActionState and Valibot, and search forms with next/form
order: 2
updated: 2026-12-22
---

Validate on the server; keep what the user typed.

## Rules

- Validate with Valibot in the action; `required` and `type="email"` are only hints.
- Return field errors and submitted values as state.
- Pass returned values to `defaultValue`; React clears fields after each action. Never return passwords.
- Disable the submit button with `pending`.
- Link errors to inputs with `aria-describedby`, in an `aria-live` node.

## Decision

| Need | Use |
| --- | --- |
| Change data | `<form action={serverAction}>` |
| Errors or a result in the form | `useActionState` in a Client Component |
| Pending state in a shared button | `useFormStatus` in a form child |
| Search or filters in the URL | `<Form action="/search">` from `next/form` |

## Snippet

```ts
// app/signup/actions.ts
'use server'
import { redirect } from 'next/navigation'
import * as v from 'valibot'
import { createUser } from '@/lib/users'

const Signup = v.object({ email: v.pipe(v.string(), v.email('Enter a valid email')) })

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
			<button disabled={pending}>Sign up</button>
		</form>
	)
}
```

## Gotchas

- Clients can change `bind` arguments; check ownership.
- `next/form` with a URL sends file names, not files.

## Sources

- [Forms](https://nextjs.org/docs/app/guides/forms)
- [Form component](https://nextjs.org/docs/app/api-reference/components/form)
