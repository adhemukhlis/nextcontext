---

title: CSP and Security Headers
description: Ship a static CSP and baseline headers from next.config.ts; reserve nonces for strict policies
order: 2
updated: 2026-12-20
---

This page decides between a static CSP and a per-request nonce, plus the baseline headers.

## Rules

- Default to a static CSP via `headers()` in `next.config.ts`.
- Use a **nonce** from `proxy.ts` only if `'unsafe-inline'` is banned; it forces dynamic rendering.
- Allow `'unsafe-eval'` in development only, for React debug stacks.
- Block framing with `frame-ancestors 'none'`; `X-Frame-Options` is legacy.
- Also send HSTS, `nosniff`, `Referrer-Policy`, and `Permissions-Policy`; set `poweredByHeader: false`.

## Decision

| If you need | Use | Why |
| --- | --- | --- |
| Static shell, CDN caching | Static CSP | No per-request work |
| Strict CSP, keep prerender | `experimental.sri` | Build-time hashes |
| No `'unsafe-inline'` at all | Nonce in `proxy.ts` | Loses shell and ISR |

## Snippet

```ts
// next.config.ts
import type { NextConfig } from 'next'

const dev = process.env.NODE_ENV === 'development'
const csp = `default-src 'self'; script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'`

const nextConfig: NextConfig = {
	poweredByHeader: false,
	async headers() {
		return [
			{
				source: '/(.*)',
				headers: [
					{
						key: 'Content-Security-Policy',
						value: csp,
					},
					{
						key: 'Strict-Transport-Security',
						value: 'max-age=63072000; includeSubDomains',
					},
					{
						key: 'X-Content-Type-Options',
						value: 'nosniff',
					},
				],
			},
		]
	},
}
export default nextConfig
```

## Gotchas

- Cache Components prerenders a static shell (PPR), which the docs call incompatible with nonces.
- Next.js reads the nonce from the request CSP header; set it there too.
- Skip `_next/static`, `_next/image`, and prefetches in the nonce `matcher`.

## Sources

- [Content Security Policy](https://nextjs.org/docs/app/guides/content-security-policy)
- [headers](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers)
- [poweredByHeader](https://nextjs.org/docs/app/api-reference/config/next-config-js/poweredByHeader)
- [cacheComponents](https://nextjs.org/docs/app/api-reference/config/next-config-js/cacheComponents)
