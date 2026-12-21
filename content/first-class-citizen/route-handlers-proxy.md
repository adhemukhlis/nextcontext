---

title: Route Handlers and Proxy
description: Use route.ts for endpoints, next.config for static routing, proxy.ts for per-request logic
order: 3
updated: 2026-12-20
---

Route Handlers serve HTTP endpoints; `proxy.ts` runs before routing. Pick the lightest tool.

## Rules

- Export HTTP verbs (`GET`, `POST`, ...) from `route.ts`; type context with `RouteContext<'/path'>`.
- Use Route Handlers for webhooks, feeds, and external clients; Server Actions for UI mutations.
- Under Cache Components a `GET` is prerendered unless it reads the request, runtime APIs, or uncached data.
- Cache data in a `'use cache'` helper; the directive can't go in the handler body.
- Prefer `redirects`, `rewrites`, and `headers` in `next.config.ts` for static rules; they run before Proxy.
- Reserve **proxy.ts** for per-request logic (auth redirects, locale detection) and keep it fast.
- Scope Proxy with a constant `config.matcher` that skips `_next/static`, `_next/image`, and public assets.

## Decision

| If you need | Use |
| --- | --- |
| Fixed path redirect or header | `next.config.ts` `redirects` / `headers` |
| Redirect based on cookie or header | `proxy.ts` |
| JSON API, webhook, RSS, file download | `app/**/route.ts` |
| Mutation from your own UI | Server Action |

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
	matcher: [
		'/dashboard/:path*',
		'/settings/:path*',
	],
}
```

## Gotchas

- `middleware.ts` is deprecated in v16; the `middleware-to-proxy` codemod renames it.
- Proxy runs on Node.js; setting a `runtime` export there throws, and `'use cache'` has no effect.
- Proxy checks are optimistic; re-verify auth in pages, actions, and handlers.
- Cache Components rejects `dynamic`, `revalidate`, and `runtime` exports in `route.ts`.

## Sources

- [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [route.js](https://nextjs.org/docs/app/api-reference/file-conventions/route)
- [Proxy](https://nextjs.org/docs/app/getting-started/proxy)
- [proxy.js](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
