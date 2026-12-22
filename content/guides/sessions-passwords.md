---
title: Sessions and Passwords
description: Build the server side of sign-in with built-in crypto: revocable sessions, Argon2id passwords, AES-GCM and a rate limit
order: 3
updated: 2026-12-22
---

The server half of accounts with email and password, with no auth library. [Sign-In Pages](/guides/sign-in-pages) adds the forms; Google sign-in, one-time codes and passkeys build on both.

## Applies

- [Authentication](/security/authentication): opaque cookie, hashed token in the store
- [Data Access Layer](/security/data-access-layer): reads check the session themselves

## Steps

### 1. Encrypt what must be read back

Hash what you only compare; encrypt what you need again, with AES-GCM. Set `ENCRYPTION_KEY` to the output of `openssl rand -base64 32`.

```ts
// src/lib/encryption.ts
import 'server-only'

function importKey() {
	return crypto.subtle.importKey('raw', Buffer.from(process.env.ENCRYPTION_KEY ?? '', 'base64'), 'AES-GCM', false, ['encrypt', 'decrypt'])
}

/** `context` ties the value to its row: it does not decrypt anywhere else. */
export async function encrypt(text: string, context: string) {
	const iv = crypto.getRandomValues(new Uint8Array(12))
	const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: Buffer.from(context) }, await importKey(), Buffer.from(text))
	return Buffer.concat([iv, new Uint8Array(data)]).toString('base64url')
}

export async function decrypt(value: string, context: string) {
	const bytes = Buffer.from(value, 'base64url')
	const algorithm = { name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: Buffer.from(context) }
	return Buffer.from(await crypto.subtle.decrypt(algorithm, await importKey(), bytes.subarray(12))).toString()
}
```

### 2. Store tokens

The browser gets a random token and the store keeps only its hash, because a lookup needs a stable output. The value next to it is encrypted. The stores in this guide are in memory; replace them with tables.

```ts
// src/lib/tokens.ts
import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { io } from 'next/cache'
import { cookies } from 'next/headers'
import { decrypt, encrypt } from '@/lib/encryption'

type Row = { value: string; expires: number }
const store = globalThis as typeof globalThis & { tokens?: Map<string, Row> }
store.tokens ??= new Map()
const rows = store.tokens
function hash(name: string, token = '') {
	return createHash('sha256').update(`${name}:${token}`).digest('hex')
}
async function open(id: string, row?: Row) {
	return row && row.expires > Date.now() ? decrypt(row.value, id) : null
}

export async function issueToken(name: string, value: string, ttl: number) {
	const token = randomBytes(32).toString('base64url')
	const id = hash(name, token)
	rows.set(id, { value: await encrypt(value, id), expires: Date.now() + ttl })
	const jar = await cookies()
	jar.set(name, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: ttl / 1000 })
}

export async function readToken(name: string) {
	const id = hash(name, (await cookies()).get(name)?.value)
	await io() // the expiry check reads the clock, which a prefetch may not do
	return open(id, rows.get(id))
}

/** Reads a token and deletes it, so it works once. */
export async function takeToken(name: string) {
	const jar = await cookies()
	const id = hash(name, jar.get(name)?.value)
	const row = rows.get(id)
	rows.delete(id)
	jar.delete(name)
	return open(id, row)
}
```

### 3. Add sessions

```ts
// src/lib/session.ts
import 'server-only'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { issueToken, readToken, takeToken } from '@/lib/tokens'

export function startSession(userId: string) {
	return issueToken('session', userId, 7 * 24 * 60 * 60 * 1000)
}
export function endSession() {
	return takeToken('session')
}

export const verifySession = cache(async () => {
	const userId = await readToken('session')
	if (!userId) redirect('/login')
	return { userId }
})
```

Every sign-in method ends in `completeSignIn`, so a second factor has one place.

```ts
// src/lib/sign-in.ts
import 'server-only'
import { redirect } from 'next/navigation'
import { startSession } from '@/lib/session'

export async function completeSignIn(userId: string): Promise<never> {
	await startSession(userId)
	redirect('/account')
}
```

### 4. Hash passwords

Argon2id comes with Bun, so run Next.js with `bun --bun` and add `@types/bun`. `checkPassword` does the same work for an unknown email, so its timing does not reveal who has an account.

```ts
// src/lib/users.ts
import 'server-only'
import { verifySession } from '@/lib/session'

type User = { id: string; email: string; hash?: string }
const store = globalThis as typeof globalThis & { users?: User[] }
store.users ??= []
const users = store.users
let decoy: Promise<string> | undefined

/** Returns null when the email is taken. Without a password, only other methods can sign in. */
export async function createUser(email: string, password?: string) {
	const hash = password ? await Bun.password.hash(password, 'argon2id') : undefined
	if (users.some((user) => user.email === email)) return null
	const id = Bun.randomUUIDv7()
	users.push({ id, email, hash })
	return id
}

export async function checkPassword(email: string, password: string) {
	const user = users.find((item) => item.email === email)
	decoy ??= Bun.password.hash('decoy', 'argon2id')
	const matches = await Bun.password.verify(password, user?.hash ?? (await decoy))
	return user?.hash && matches ? user.id : null
}

export async function getAccount() {
	const { userId } = await verifySession()
	return { email: users.find((user) => user.id === userId)?.email ?? '' }
}
```

### 5. Limit attempts

```ts
// src/lib/rate-limit.ts
import 'server-only'

const hits = new Map<string, { count: number; reset: number }>()

export function allow(key: string, limit = 5, window = 15 * 60 * 1000) {
	const now = Date.now()
	const hit = hits.get(key)
	if (!hit || hit.reset < now) hits.set(key, { count: 1, reset: now + window })
	else hit.count++
	return (hits.get(key)?.count ?? 0) <= limit
}
```

## Check

- `next build` passes. The files have no pages yet; [Sign-In Pages](/guides/sign-in-pages) lists what to test in the browser.
- One hash uses 64 MB. Size the server for the sign-ins you expect at once.

## Before production

- Make `takeToken` one atomic statement, such as `DELETE … RETURNING`, so a token cannot be used twice in parallel.
- Keep the rate limit in a store that all instances share, and limit by IP too.
- Delete a user's other sessions when the password changes.
- Keep `ENCRYPTION_KEY` out of the database and its backups. Losing it ends every session.

## Sources

- [Authentication](https://nextjs.org/docs/app/guides/authentication)
- [Data Security](https://nextjs.org/docs/app/guides/data-security)
- [Bun password hashing](https://bun.com/docs/guides/util/hash-a-password)
- [Bun UUIDv7](https://bun.com/docs/guides/util/javascript-uuid)
