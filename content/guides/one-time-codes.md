---
title: One-Time Codes (TOTP)
description: Add a second factor that works with any authenticator app, with replay protection and recovery codes
order: 6
updated: 2026-12-26
builds-on: sign-in-pages
---

Ask for a six-digit code after the password. This builds on [Sign-In Pages](/guides/sign-in-pages) and replaces one of its files.

## Applies

- [Authentication](/security/authentication): no session until both factors pass
- [Forms](/mutations/forms): one form for the code

## Steps

### 1. Check codes and store the factor

A code is an HMAC of the current 30-second step. Accept one step either side for clock drift, and never the same step twice. The secret is stored encrypted.

```ts
// src/lib/totp.ts
import 'server-only'
import { createHash, createHmac, randomBytes } from 'node:crypto'
import { decrypt, encrypt } from '@/lib/encryption'

type Factor = { secret: string; lastStep: number; recovery: Set<string> }
const store = globalThis as typeof globalThis & { factors?: Map<string, Factor> }
store.factors ??= new Map()
const factors = store.factors
const base32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
function hash(code: string) {
	return createHash('sha256').update(code).digest('hex')
}

/** 160 random bits in the form that authenticator apps expect. */
export function createSecret() {
	return [...randomBytes(32)].map((byte) => base32[byte % 32]).join('')
}

function codeAt(secret: string, step: number) {
	const bits = Array.from(secret, (char) => base32.indexOf(char).toString(2).padStart(5, '0')).join('')
	const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => Number.parseInt(byte, 2)))
	const counter = Buffer.alloc(8)
	counter.writeBigUInt64BE(BigInt(step))
	const mac = createHmac('sha1', key).update(counter).digest()
	return String((mac.readUInt32BE(mac[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

function matchStep(secret: string, code: string, lastStep: number) {
	const now = Math.floor(Date.now() / 30_000)
	return [now - 1, now, now + 1].find((step) => step > lastStep && codeAt(secret, step) === code)
}

export function hasFactor(userId: string) {
	return factors.has(userId)
}

/** Turns the factor on once a code proves that the app works. Returns the recovery codes. */
export async function enableFactor(userId: string, secret: string, code: string) {
	const lastStep = matchStep(secret, code, 0)
	if (!lastStep) return null
	const recovery = Array.from({ length: 8 }, () => randomBytes(10).toString('hex'))
	factors.set(userId, { secret: await encrypt(secret, userId), lastStep, recovery: new Set(recovery.map(hash)) })
	return recovery
}

export async function checkFactor(userId: string, code: string) {
	const factor = factors.get(userId)
	if (!factor) return false
	if (factor.recovery.delete(hash(code))) return true
	const secret = await decrypt(factor.secret, userId)
	const step = matchStep(secret, code, factor.lastStep)
	factor.lastStep = step ?? factor.lastStep
	return !!step
}
```

### 2. Hold back the session

With a second factor on, the browser gets a five-minute `mfa` token instead of a session.

```ts
// src/lib/sign-in.ts
import 'server-only'
import { redirect } from 'next/navigation'
import { startSession } from '@/lib/session'
import { issueToken } from '@/lib/tokens'
import { hasFactor } from '@/lib/totp'

export async function completeSignIn(userId: string): Promise<never> {
	if (hasFactor(userId)) {
		await issueToken('mfa', userId, 5 * 60 * 1000)
		redirect('/login/code')
	}
	await startSession(userId)
	redirect('/account')
}
```

### 3. Write the actions

```ts
// src/app/account/mfa/actions.ts
'use server'
import { redirect } from 'next/navigation'
import { allow } from '@/lib/rate-limit'
import { startSession, verifySession } from '@/lib/session'
import { issueToken, readToken, takeToken } from '@/lib/tokens'
import { checkFactor, createSecret, enableFactor, hasFactor } from '@/lib/totp'

export type State = { secret?: string; recovery?: string[]; error?: string }

export async function setUp(state: State, data: FormData): Promise<State> {
	const { userId } = await verifySession()
	if (hasFactor(userId)) return { error: 'Already on' }
	const secret = await readToken('mfa-setup')
	if (!state.secret || !secret) {
		const created = createSecret()
		await issueToken('mfa-setup', created, 10 * 60 * 1000)
		return { secret: created }
	}
	const recovery = await enableFactor(userId, secret, String(data.get('code')))
	if (!recovery) return { secret, error: 'Wrong code' }
	await takeToken('mfa-setup')
	return { recovery }
}

export async function enterCode(_previous: State, data: FormData): Promise<State> {
	const userId = await readToken('mfa')
	if (!userId) redirect('/login')
	if (!allow(`mfa:${userId}`)) return { error: 'Too many attempts' }
	if (!(await checkFactor(userId, String(data.get('code')).trim()))) return { error: 'Wrong code' }
	await takeToken('mfa')
	await startSession(userId)
	redirect('/account')
}
```

### 4. Add the pages

```tsx
// src/app/account/mfa/_components/form.tsx
'use client'
import { useActionState } from 'react'
import { type State, enterCode, setUp } from '@/app/account/mfa/actions'

function Code() {
	return <input name="code" aria-label="Code" autoComplete="one-time-code" required />
}

export function CodeForm() {
	const [{ error }, action, pending] = useActionState(enterCode, {})
	return <form action={action}><Code /><p role="alert">{error}</p><button type="submit" disabled={pending}>Continue</button></form>
}

export function SetUpForm() {
	const [{ secret, recovery, error }, action, pending] = useActionState<State, FormData>(setUp, {})
	if (recovery) return <><p>Save these recovery codes:</p><pre>{recovery.join('\n')}</pre></>
	return (
		<form action={action}>
			{secret ? (
				<>
					<p>Add this key to your app: <code>{secret}</code></p>
					<a href={`otpauth://totp/Example?secret=${secret}`}>Open in an app</a>
					<Code />
				</>
			) : null}
			<p role="alert">{error}</p>
			<button type="submit" disabled={pending}>{secret ? 'Turn on' : 'Set up'}</button>
		</form>
	)
}
```

```tsx
// src/app/account/mfa/page.tsx
import { SetUpForm } from '@/app/account/mfa/_components/form'

export default function Page() {
	return <main><h1>Two-step sign-in</h1><SetUpForm /></main>
}
```

```tsx
// src/app/login/code/page.tsx
import { CodeForm } from '@/app/account/mfa/_components/form'

export default function Page() {
	return <main><h1>Enter your code</h1><CodeForm /></main>
}
```

## Check

- With the factor on, the right password leads to `/login/code`, and `/account` still redirects to `/login`.
- Each code and each recovery code works once.
- The sixth attempt within 15 minutes is refused.

## Before production

- Ask for the password again before turning the factor on or off.

## Sources

- [Authentication](https://nextjs.org/docs/app/guides/authentication)
- [TOTP, RFC 6238](https://www.rfc-editor.org/rfc/rfc6238)
