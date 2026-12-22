---
title: Redirects
description: Choose config redirects, redirect(), permanentRedirect() or proxy, and get the right status code
order: 4
updated: 2026-12-22
---

Redirect as early as you can: config first, then proxy, then rendering.

## Rules

- Put moved URLs in `redirects()` in `next.config.ts`, with `permanent: true`.
- After a successful action, call `redirect()` outside `try/catch`; it throws.
- Use `permanentRedirect()` only when a record's own URL changed, such as a renamed profile.
- Redirect visitors without a session in `proxy.ts`, and check again where data is read.
- Accept only relative paths you know in a `?next=` parameter.
- Point old URLs straight at the final URL; avoid chains.

## Decision

| Where | Status |
| --- | --- |
| `redirects()` in config | 308, or 307 with `permanent: false` |
| `redirect()` in a page, before streaming | 307 |
| `redirect()` in a Route Handler | 307, method kept |
| `redirect()` in a Server Action | Client navigation; 303 without JavaScript |
| `redirect()` after streaming starts | 200, then the browser moves |
| `NextResponse.redirect()` in proxy | 307, or the one you pass |

## Snippet

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	cacheComponents: true,
	async redirects() {
		return [
			{ source: '/blog/:slug', destination: '/articles/:slug', permanent: true },
			{ source: '/docs/:path*', destination: 'https://docs.example.com/:path*', permanent: false },
		]
	},
}

export default nextConfig
```

## Gotchas

- Sources ignore case, so `/About` to `/about` loops. Do that one in proxy.
- Browsers cache a 308 for a long time; use 307 until you are sure.
- A form that posts to a Route Handler needs `Response.redirect(url, 303)`; a 307 posts again.
- Query strings are passed on to the destination.

## Sources

- [Redirecting](https://nextjs.org/docs/app/guides/redirecting)
- [redirect](https://nextjs.org/docs/app/api-reference/functions/redirect)
- [redirects](https://nextjs.org/docs/app/api-reference/config/next-config-js/redirects)
