---
title: Proxy
description: Keep static routing in next.config.ts and reserve proxy.ts for decisions that need the request
order: 2
updated: 2026-12-22
---

`proxy.ts` runs before a route renders. This page decides what belongs there and what belongs in `next.config.ts`.

## Rules

- Start with `redirects`, `rewrites` and `headers` in `next.config.ts`, including their `has` and `missing` conditions.
- Add **proxy.ts** only for logic config cannot express: session redirects, locale negotiation, a CSP nonce.
- Keep one `proxy.ts` next to `app/` (in `src/` if you use it) and export a function named `proxy`.
- Always set `config.matcher`, with constant values, to only the paths that need it.
- Read cookies and headers only; do no database work or slow fetches.
- Treat its auth checks as optimistic, and verify again in the Data Access Layer.

## Decision

| If you need | Use |
| --- | --- |
| Fixed redirect, rewrite or header | `next.config.ts` |
| Rewrite on the presence of a header or cookie | `next.config.ts` with `has` |
| Redirect visitors without a session | `proxy.ts` |
| Real authorization | Data Access Layer |

## Snippet

```ts
// proxy.ts
import { NextResponse, type NextRequest } from 'next/server'

export function proxy(request: NextRequest) {
	if (!request.cookies.has('session')) {
		return NextResponse.redirect(new URL('/login', request.url))
	}
	return NextResponse.next()
}

export const config = {
	matcher: ['/dashboard/:path*', '/settings/:path*'],
}
```

## Gotchas

- Without a `matcher`, Proxy also runs for `_next/static`, `_next/image` and `public/` files.
- Config `headers` and `redirects` run before Proxy; config `rewrites` run after it.
- A Server Action is a POST to the page that uses it, so moving one can drop its Proxy coverage.
- It runs on Node.js; exporting `runtime` throws, and `'use cache'` and `fetch` cache options have no effect.
- `middleware.ts` is the deprecated name of this file.

## Sources

- [Proxy](https://nextjs.org/docs/app/getting-started/proxy)
- [proxy.js](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
- [rewrites](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites)
