---
title: Observability
description: Report server and browser errors from the instrumentation files, and write structured logs to stdout
order: 3
updated: 2026-12-22
---

Two files report errors; no tracing package needed.

## Rules

- Export `onRequestError` from `instrumentation.ts`, and await whatever it sends.
- Use `register()` for startup checks; the server takes no requests until it resolves.
- Write one JSON object per line and let the platform collect it.
- Log the error `digest`; it links a visitor's error page to the server log.
- Never log cookies, tokens or request bodies.
- Listen for browser errors in `instrumentation-client.ts`; it runs before hydration.

## Do / Don't

| Do | Don't |
| --- | --- |
| `onRequestError` for all routes | `try/catch` with logging in each page |
| Return expected errors as values | Throw them to get them logged |

## Snippet

```ts
// instrumentation.ts
import type { Instrumentation } from 'next'

export async function register() {
	await import('@/lib/env') // throws if one is missing
}

export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
	const { message, stack, digest } = error as Error & { digest?: string }
	console.error(
		JSON.stringify({
			level: 'error',
			message,
			stack,
			digest,
			method: request.method,
			path: request.path.split('?')[0],
			route: context.routePath,
			type: context.routeType,
		}),
	)
}
```

```ts
// instrumentation-client.ts
function send(message: string) {
	return navigator.sendBeacon('/api/errors', JSON.stringify({ message }))
}

window.addEventListener('error', (event) => send(event.message))
window.addEventListener('unhandledrejection', (event) => send(String(event.reason)))
```

## Gotchas

- Both files belong in the project root, or in `src/` if you use it, never in `app/`.
- The `logging` option in `next.config.ts` affects only `next dev`.
- Errors that `error.tsx` catches never reach `window`; report them there, in an effect.

## Sources

- [Instrumentation](https://nextjs.org/docs/app/guides/instrumentation)
- [instrumentation.js](https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation)
- [instrumentation-client.js](https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation-client)
