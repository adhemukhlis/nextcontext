---
title: Form With a Server Action
description: Build a public guestbook with a validated form, inline errors, and a cached list that updates after each write
order: 1
updated: 2026-12-26
---

A guestbook at `/guestbook`: anyone can post, errors appear next to the field, and the new message shows at once. The page stays prerendered.

## Applies

- [Server Actions](/mutations/server-actions): the write is a public endpoint
- [Forms](/mutations/forms): state, pending and accessible errors
- [Revalidation After Writes](/mutations/revalidation): `updateTag` after the write
- [Data Access Layer](/security/data-access-layer): one server-only module owns the data
- [Error Handling](/errors/error-handling): expected errors are values, the rest are thrown

## Steps

### 1. Create the data layer

The store is in memory so the guide runs as is. Replace the two function bodies with your database and keep the signatures; until then, a saved page can outlive the store after a restart, which `next build` resets. `Bun.randomUUIDv7()` gives IDs that sort by time; its types come from `@types/bun`.

```ts
// src/lib/messages.ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'

export type Message = { id: string; name: string; text: string }

const store = globalThis as typeof globalThis & { messages?: Message[] }

export async function getMessages(): Promise<Message[]> {
	'use cache'
	cacheLife('hours')
	cacheTag('messages')
	return (store.messages ?? []).slice(0, 50)
}

export async function addMessage(input: Omit<Message, 'id'>): Promise<void> {
	store.messages = [{ id: Bun.randomUUIDv7(), ...input }, ...(store.messages ?? [])]
}
```

### 2. Write the action

Validate, write, invalidate, then return the new form state. Do not catch errors from `addMessage`: a failed write is a bug for `error.tsx`, not a field error.

```ts
// src/app/guestbook/actions.ts
'use server'
import { updateTag } from 'next/cache'
import * as v from 'valibot'
import { addMessage } from '@/lib/messages'

const Input = v.object({
	name: v.pipe(v.string(), v.trim(), v.nonEmpty('Enter your name'), v.maxLength(50, 'Use 50 characters or fewer')),
	text: v.pipe(v.string(), v.trim(), v.nonEmpty('Enter a message'), v.maxLength(500, 'Use 500 characters or fewer')),
})

type Fields = { name: string; text: string }
export type State = { values: Fields; errors: Partial<Fields>; sent: boolean }

export async function sendMessage(_previous: State, data: FormData): Promise<State> {
	const values = { name: String(data.get('name') ?? ''), text: String(data.get('text') ?? '') }
	const result = v.safeParse(Input, values)
	if (!result.success) {
		const { nested } = v.flatten<typeof Input>(result.issues)
		return { values, errors: { name: nested?.name?.[0], text: nested?.text?.[0] }, sent: false }
	}
	await addMessage(result.output)
	updateTag('messages')
	return { values: { name: result.output.name, text: '' }, errors: {}, sent: true }
}
```

### 3. Build the form

This is the only Client Component. It holds no copy of the data, only the state the action returns. For a form about one record, add `<input type="hidden" name="id" value={id} />`. Do not `bind` the ID in this component; bind it in the page if you need to.

```tsx
// src/app/guestbook/_components/form.tsx
'use client'
import { useActionState } from 'react'
import { type State, sendMessage } from '@/app/guestbook/actions'

const initial: State = { values: { name: '', text: '' }, errors: {}, sent: false }

export function GuestbookForm() {
	const [{ values, errors, sent }, action, pending] = useActionState(sendMessage, initial)
	return (
		<form action={action}>
			<label htmlFor="name">Name</label>
			<input id="name" name="name" required maxLength={50} defaultValue={values.name} aria-invalid={!!errors.name} aria-describedby="name-error" />
			<p id="name-error" aria-live="polite">{errors.name}</p>

			<label htmlFor="text">Message</label>
			<textarea id="text" name="text" required maxLength={500} defaultValue={values.text} aria-invalid={!!errors.text} aria-describedby="text-error" />
			<p id="text-error" aria-live="polite">{errors.text}</p>

			<button type="submit" disabled={pending}>{pending ? 'Sending…' : 'Send'}</button>
			<p role="status">{sent && !pending ? 'Message sent' : ''}</p>
		</form>
	)
}
```

### 4. Render the page

```tsx
// src/app/guestbook/page.tsx
import { GuestbookForm } from '@/app/guestbook/_components/form'
import { getMessages } from '@/lib/messages'

export default async function Page() {
	const messages = await getMessages()
	return (
		<main>
			<h1>Guestbook</h1>
			<GuestbookForm />
			<ul>
				{messages.map(({ id, name, text }) => (
					<li key={id}><b>{name}</b>: {text}</li>
				))}
			</ul>
		</main>
	)
}
```

## Check

- `next build` lists `/guestbook` as static (○).
- Sending spaces as a name shows "Enter your name" and keeps the message you typed.
- A sent message appears in the list without a reload, and is still there after one.
- With JavaScript disabled, the form still posts and shows its errors.

## Before production

- Rate-limit the action by IP or account; it is open to anyone.
- If posting needs an account, check the session first in `addMessage`, and take the author from it, never from the form.

## Sources

- [Forms](https://nextjs.org/docs/app/guides/forms)
- [Mutating Data](https://nextjs.org/docs/app/getting-started/mutating-data)
- [updateTag](https://nextjs.org/docs/app/api-reference/functions/updateTag)
