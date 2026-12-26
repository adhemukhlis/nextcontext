---
title: Sign-In Pages
description: Build sign-up, sign-in, sign-out and a protected account page on top of the session and password layer
order: 4
updated: 2026-12-26
builds-on: sessions-passwords
---

The browser half of accounts: two forms, a protected page and sign-out. Start from the files in [Sessions and Passwords](/guides/sessions-passwords).

## Applies

- [Forms](/mutations/forms): errors as state, passwords never returned
- [Server Actions](/mutations/server-actions): public endpoints that validate their input
- [Streaming and Suspense](/data/streaming-suspense): only the account part waits for the cookie

## Steps

### 1. Write the actions

A failed sign-in always gives the same message, whether the email or the password was wrong.

```ts
// src/app/login/actions.ts
'use server'
import { redirect } from 'next/navigation'
import * as v from 'valibot'
import { allow } from '@/lib/rate-limit'
import { endSession } from '@/lib/session'
import { completeSignIn } from '@/lib/sign-in'
import { checkPassword, createUser } from '@/lib/users'

const Input = v.object({
	email: v.pipe(v.string(), v.trim(), v.toLowerCase(), v.email('Enter a valid email')),
	password: v.pipe(v.string(), v.minLength(12, 'Use at least 12 characters'), v.maxLength(200)),
})
export type State = { email: string; error: string }

export async function signUp(_previous: State, data: FormData): Promise<State> {
	const email = String(data.get('email'))
	const input = v.safeParse(Input, { email, password: data.get('password') })
	if (!input.success) return { email, error: input.issues[0].message }
	const userId = await createUser(input.output.email, input.output.password)
	if (!userId) return { email, error: 'This email already has an account' }
	return completeSignIn(userId)
}

export async function signIn(_previous: State, data: FormData): Promise<State> {
	const email = String(data.get('email'))
	const input = v.safeParse(Input, { email, password: data.get('password') })
	if (!input.success) return { email, error: 'Wrong email or password' }
	if (!allow(`login:${input.output.email}`)) return { email, error: 'Too many attempts. Try again later.' }
	const userId = await checkPassword(input.output.email, input.output.password)
	if (!userId) return { email, error: 'Wrong email or password' }
	return completeSignIn(userId)
}

export async function signOut() {
	await endSession()
	redirect('/login')
}
```

### 2. Build one form for both pages

```tsx
// src/app/login/_components/form.tsx
'use client'
import { useActionState } from 'react'
import type { State } from '@/app/login/actions'

type Props = { action: (state: State, data: FormData) => Promise<State>; label: string; isNew?: boolean }

export function AuthForm({ action, label, isNew }: Props) {
	const [state, submit, pending] = useActionState(action, { email: '', error: '' })
	return (
		<form action={submit}>
			<input name="email" type="email" aria-label="Email" autoComplete="username" required defaultValue={state.email} />
			<input name="password" type="password" aria-label="Password" autoComplete={isNew ? 'new-password' : 'current-password'} required />
			<p role="alert">{state.error}</p>
			<button type="submit" disabled={pending}>{label}</button>
		</form>
	)
}
```

```tsx
// src/app/login/page.tsx
import Link from 'next/link'
import { signIn } from '@/app/login/actions'
import { AuthForm } from '@/app/login/_components/form'

export default function Page() {
	return (
		<main>
			<h1>Sign in</h1>
			<AuthForm action={signIn} label="Sign in" />
			<Link href="/signup">Create an account</Link>
		</main>
	)
}
```

```tsx
// src/app/signup/page.tsx
import { signUp } from '@/app/login/actions'
import { AuthForm } from '@/app/login/_components/form'

export default function Page() {
	return (
		<main>
			<h1>Create an account</h1>
			<AuthForm action={signUp} label="Sign up" isNew />
		</main>
	)
}
```

### 3. Protect the account page

`getAccount` checks the session itself, so the page needs no check of its own. It reads the cookie, so it goes under `<Suspense>`.

```tsx
// src/app/account/page.tsx
import { Suspense } from 'react'
import { signOut } from '@/app/login/actions'
import { getAccount } from '@/lib/users'

async function Account() {
	const { email } = await getAccount()
	return <p>Signed in as {email}</p>
}

export default function Page() {
	return (
		<main>
			<h1>Account</h1>
			<Suspense fallback={<p>Loading…</p>}>
				<Account />
			</Suspense>
			<form action={signOut}><button type="submit">Sign out</button></form>
		</main>
	)
}
```

## Check

- `next build` marks `/login` and `/signup` ○ and `/account` ◐.
- `/account` without a session ends at `/login`.
- A wrong password and an unknown email give the same message. The sixth attempt within 15 minutes is refused.
- After signing out, the old cookie value no longer works.

## Before production

- Confirm the email address by mail before trusting it, and add a password reset; both can use `issueToken`-style single-use tokens.
- Sign-up reveals that an email is registered. If that matters, always answer "check your mail".

## Sources

- [Authentication](https://nextjs.org/docs/app/guides/authentication)
- [Authentication with Cache Components](https://nextjs.org/docs/app/guides/authentication-with-cache-components)
