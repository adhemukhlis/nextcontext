---
title: Passkeys
description: Add passkey sign-in with the browser WebAuthn API and node:crypto, checking challenge, origin, user verification and signature
order: 7
updated: 2026-12-22
builds-on: sign-in-pages
---

The device signs a challenge and the server checks the signature; no password, no second factor. Builds on [Sign-In Pages](/guides/sign-in-pages).

## Applies

- [Authentication](/security/authentication): the same session as any other sign-in
- [Server Actions](/mutations/server-actions): what the browser returns is untrusted

## Steps

### 1. Check what the browser returns

The challenge works once, so a captured response cannot be replayed. The origin check refuses responses made on another site. Set `APP_URL` to your origin.

```ts
// src/lib/passkeys.ts
import 'server-only'
import { createHash, createPublicKey, randomBytes, verify } from 'node:crypto'
import * as v from 'valibot'
import { issueToken, takeToken } from '@/lib/tokens'

type Passkey = { userId: string; publicKey: Buffer }
const store = globalThis as typeof globalThis & { passkeys?: Map<string, Passkey> }
store.passkeys ??= new Map()
const passkeys = store.passkeys

const text = v.pipe(v.string(), v.maxLength(10_000))
const Credential = v.object({
	id: text,
	response: v.object({ clientDataJSON: text, authenticatorData: text, publicKey: v.optional(text, ''), signature: v.optional(text, '') }),
})
const Client = v.object({ type: v.string(), challenge: v.string(), origin: v.string() })

const app = new URL(process.env.APP_URL ?? 'http://localhost:3000')
export const rpId = app.hostname
function bytes(value: string) {
	return Buffer.from(value, 'base64url')
}
function sha256(value: string | Buffer) {
	return createHash('sha256').update(value).digest()
}

export async function createChallenge() {
	const challenge = randomBytes(32).toString('base64url')
	await issueToken('passkey', challenge, 5 * 60 * 1000)
	return challenge
}

async function isValid(type: string, response: { clientDataJSON: string; authenticatorData: string }) {
	const challenge = await takeToken('passkey')
	const client = v.parse(Client, JSON.parse(bytes(response.clientDataJSON).toString()))
	const data = bytes(response.authenticatorData)
	const verified = (data[32] & 0b101) === 0b101 // user present and user verified
	const sameSite = client.origin === app.origin && data.subarray(0, 32).equals(sha256(rpId))
	return !!challenge && client.challenge === challenge && client.type === type && sameSite && verified
}

export async function addPasskey(userId: string, input: unknown) {
	const { id, response } = v.parse(Credential, input)
	if (!(await isValid('webauthn.create', response)) || passkeys.has(id)) return false
	passkeys.set(id, { userId, publicKey: bytes(response.publicKey) })
	return true
}

export async function checkPasskey(input: unknown) {
	const { id, response } = v.parse(Credential, input)
	const passkey = passkeys.get(id)
	if (!(await isValid('webauthn.get', response)) || !passkey) return null
	const signed = Buffer.concat([bytes(response.authenticatorData), sha256(bytes(response.clientDataJSON))])
	const key = createPublicKey({ key: passkey.publicKey, format: 'der', type: 'spki' })
	return verify('sha256', signed, key, bytes(response.signature)) ? passkey.userId : null
}
```

### 2. Write the actions

Sign-in calls `startSession` directly: a passkey with user verification is already two factors.

```ts
// src/app/login/passkey/actions.ts
'use server'
import { redirect } from 'next/navigation'
import { addPasskey, checkPasskey, createChallenge, rpId } from '@/lib/passkeys'
import { startSession, verifySession } from '@/lib/session'
import { getAccount } from '@/lib/users'

export async function startRegistration(): Promise<PublicKeyCredentialCreationOptionsJSON> {
	const { userId } = await verifySession()
	const { email } = await getAccount()
	return {
		challenge: await createChallenge(),
		rp: { id: rpId, name: 'Example' },
		user: { id: Buffer.from(userId).toString('base64url'), name: email, displayName: email },
		pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
		authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
	}
}

export async function finishRegistration(credential: unknown) {
	const { userId } = await verifySession()
	return addPasskey(userId, credential)
}

export async function startSignIn(): Promise<PublicKeyCredentialRequestOptionsJSON> {
	return { challenge: await createChallenge(), rpId, userVerification: 'required' }
}

export async function finishSignIn(credential: unknown) {
	const userId = await checkPasskey(credential)
	if (!userId) return false
	await startSession(userId)
	redirect('/account')
}
```

### 3. Add the buttons

```tsx
// src/app/login/passkey/_components/buttons.tsx
'use client'
import { useState, useTransition } from 'react'
import { finishRegistration, finishSignIn, startRegistration, startSignIn } from '@/app/login/passkey/actions'

async function register() {
	const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(await startRegistration())
	const credential = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential
	return (await finishRegistration(credential.toJSON())) ? 'Passkey added' : 'Not accepted'
}

async function signIn() {
	const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(await startSignIn())
	const credential = (await navigator.credentials.get({ publicKey })) as PublicKeyCredential
	await finishSignIn(credential.toJSON())
	return 'Not accepted'
}

function PasskeyButton({ run, label }: { run: () => Promise<string>; label: string }) {
	const [message, setMessage] = useState('')
	const [pending, start] = useTransition()
	function click() {
		start(async () => {
			const result = await run().catch((error) => {
				if (error instanceof DOMException) return 'Cancelled'
				throw error // a redirect or a bug
			})
			setMessage(result)
		})
	}
	return <><button type="button" disabled={pending} onClick={click}>{label}</button><p role="status">{message}</p></>
}

export function AddPasskey() {
	return <PasskeyButton run={register} label="Add a passkey" />
}
export function PasskeySignIn() {
	return <PasskeyButton run={signIn} label="Sign in with a passkey" />
}
```

Render `<PasskeySignIn />` on the sign-in page and `<AddPasskey />` on the account page.

## Check

- After adding a passkey and signing out, the button signs you in.
- Closing the browser prompt shows "Cancelled", and a replayed response is refused.
- `localhost` works without HTTPS; any other host needs it.

## Before production

- List a user's passkeys with a way to remove each, and keep a second way to sign in.

## Sources

- [Authentication](https://nextjs.org/docs/app/guides/authentication)
- [Web Authentication](https://www.w3.org/TR/webauthn-3/)
