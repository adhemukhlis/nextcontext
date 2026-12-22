---
title: Authentication
description: Keep sessions in your database behind an opaque cookie, and verify them in the Data Access Layer
order: 2
updated: 2026-12-22
---

Cookies, built-in crypto and a table.

## Rules

- Put a random token in the cookie and only its hash in the database.
- Call `verifySession()` in every DAL function and Server Action.
- Read the session inside `<Suspense>`, never at the top of a layout.
- In `proxy.ts`, only check that the cookie exists, then redirect.
- Hash passwords with `Bun.password.hash()` (Argon2id); rate-limit sign-in.
- Encrypt secrets you must read back (AES-GCM).
- Sign-out deletes the row.

## Do / Don't

| Do | Don't |
| --- | --- |
| Check in the DAL | Check only in a layout or proxy |
| Pass `userId` to an unexported `'use cache'` function | Call `cookies()` in `'use cache'` |

## Snippet

```ts
// lib/session.ts
import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { db } from '@/lib/db'

const week = 7 * 24 * 60 * 60 * 1000

async function hash(token: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))
	return Buffer.from(digest).toString('hex')
}

export async function createSession(userId: string) {
	const token = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url')
	const expires = new Date(Date.now() + week)
	await db.insertSession({ id: await hash(token), userId, expires })
	const jar = await cookies()
	jar.set('session', token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', expires })
}

export const verifySession = cache(async () => {
	const token = (await cookies()).get('session')?.value
	const session = token && (await db.findSession(await hash(token)))
	if (!session || session.expires < new Date()) redirect('/login')
	return { userId: session.userId as string }
})
```

## Gotchas

- In a Route Handler, answer 401 instead of redirecting.
- `Bun.password` needs `bun --bun next`.
- Next.js suggests a library; built-ins suffice.

## Sources

- [Authentication](https://nextjs.org/docs/app/guides/authentication)
- [Authentication with Cache Components](https://nextjs.org/docs/app/guides/authentication-with-cache-components)
