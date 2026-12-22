---
title: Google Sign-In With PKCE
description: Add Google sign-in with fetch and two Route Handlers, using state, PKCE and a safe rule for linking accounts
order: 5
updated: 2026-12-22
builds-on: sign-in-pages
---

OAuth is two redirects and two requests, so it needs no library. This adds Google to the accounts from [Sign-In Pages](/guides/sign-in-pages); other OpenID Connect providers mostly differ in their URLs.

## Applies

- [Route Handlers](/endpoints/route-handlers): the provider calls back with a GET
- [Authentication](/security/authentication): the same session as any other sign-in
- [Environment Variables](/foundations/environment-variables): the secret stays on the server

## Steps

### 1. Register the app

In the Google Cloud console, create a web OAuth client with the redirect URI `<APP_URL>/login/google/callback`. Set `APP_URL`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### 2. Talk to Google

The verifier never reaches the browser, so a stolen `code` is useless. The profile comes from Google over HTTPS, so there is no token signature to check.

```ts
// src/lib/google.ts
import 'server-only'
import { createHash } from 'node:crypto'
import * as v from 'valibot'

const endpoints = {
	authorize: 'https://accounts.google.com/o/oauth2/v2/auth',
	token: 'https://oauth2.googleapis.com/token',
	profile: 'https://openidconnect.googleapis.com/v1/userinfo',
} as const
const Token = v.object({ access_token: v.string() })
const Profile = v.object({ sub: v.string(), email: v.pipe(v.string(), v.toLowerCase()), email_verified: v.boolean() })

const { APP_URL, GOOGLE_CLIENT_ID = '', GOOGLE_CLIENT_SECRET = '' } = process.env
const redirect_uri = `${APP_URL}/login/google/callback`

export function authorizeUrl(state: string, verifier: string) {
	const query = new URLSearchParams({
		client_id: GOOGLE_CLIENT_ID,
		redirect_uri,
		response_type: 'code',
		scope: 'openid email',
		state,
		code_challenge: createHash('sha256').update(verifier).digest('base64url'),
		code_challenge_method: 'S256',
	})
	return `${endpoints.authorize}?${query.toString()}` as const
}

/** Returns null when Google rejects the code. */
export async function getProfile(code: string, verifier: string) {
	const token = await fetch(endpoints.token, {
		method: 'POST',
		body: new URLSearchParams({
			client_id: GOOGLE_CLIENT_ID,
			client_secret: GOOGLE_CLIENT_SECRET,
			redirect_uri,
			grant_type: 'authorization_code',
			code,
			code_verifier: verifier,
		}),
	})
	if (!token.ok) return null
	const { access_token } = v.parse(Token, await token.json())
	const profile = await fetch(endpoints.profile, { headers: { authorization: `Bearer ${access_token}` } })
	return profile.ok ? v.parse(Profile, await profile.json()) : null
}
```

### 3. Link accounts by Google's ID

Match on `sub`, never on the email. Refuse an email that already has an account: an attacker may have signed up with it first.

```ts
// src/lib/identities.ts
import 'server-only'
import { createUser } from '@/lib/users'

const store = globalThis as typeof globalThis & { identities?: Map<string, string> }
store.identities ??= new Map()
const identities = store.identities

/** Returns null when the email belongs to an account that is not linked. */
export async function findOrCreateUser(sub: string, email: string) {
	const known = identities.get(sub)
	if (known) return known
	const userId = await createUser(email)
	if (userId) identities.set(sub, userId)
	return userId
}
```

### 4. Add the two redirects

`state` ties the callback to the browser that started the sign-in, and `takeToken` makes it work once.

```ts
// src/app/login/google/route.ts
import { randomBytes } from 'node:crypto'
import { redirect } from 'next/navigation'
import { authorizeUrl } from '@/lib/google'
import { issueToken } from '@/lib/tokens'

export async function GET() {
	const [state, verifier] = [0, 1].map(() => randomBytes(32).toString('base64url'))
	await issueToken('google', `${state}.${verifier}`, 10 * 60 * 1000)
	redirect(authorizeUrl(state, verifier))
}
```

```ts
// src/app/login/google/callback/route.ts
import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { getProfile } from '@/lib/google'
import { findOrCreateUser } from '@/lib/identities'
import { completeSignIn } from '@/lib/sign-in'
import { takeToken } from '@/lib/tokens'

export async function GET({ nextUrl }: NextRequest) {
	const [state, verifier] = (await takeToken('google'))?.split('.') ?? []
	const code = nextUrl.searchParams.get('code')
	if (!code || !state || nextUrl.searchParams.get('state') !== state) redirect('/login?error=google')
	const profile = await getProfile(code, verifier)
	if (!profile?.email_verified) redirect('/login?error=google')
	const userId = await findOrCreateUser(profile.sub, profile.email)
	if (!userId) redirect('/login?error=email')
	return completeSignIn(userId)
}
```

### 5. Link to it from the sign-in page

Use `<a>`, not `<Link>`: a prefetch would start a sign-in.

```tsx
// src/app/login/page.tsx
import { Suspense } from 'react'
import { signIn } from '@/app/login/actions'
import { AuthForm } from '@/app/login/_components/form'

const messages = new Map([
	['google', 'Google sign-in failed. Try again.'],
	['email', 'This email already has an account. Use your password.'],
])

async function Problem({ searchParams }: Pick<PageProps<'/login'>, 'searchParams'>) {
	return <p role="alert">{messages.get(String((await searchParams).error))}</p>
}

export default function Page({ searchParams }: PageProps<'/login'>) {
	return (
		<main>
			<h1>Sign in</h1>
			<Suspense><Problem searchParams={searchParams} /></Suspense>
			<AuthForm action={signIn} label="Sign in" />
			<a href="/login/google">Continue with Google</a>
		</main>
	)
}
```

## Check

- Signing in with Google lands on `/account`; a second time reuses the same account.
- Opening the callback URL again, or with another `state`, ends at `/login?error=google`.
- An email that signed up with a password is refused, not linked.

## Before production

- Let signed-in users link Google from their account page; that is the safe way to join accounts.

## Sources

- [Authentication](https://nextjs.org/docs/app/guides/authentication)
- [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect)
- [PKCE, RFC 7636](https://www.rfc-editor.org/rfc/rfc7636)
