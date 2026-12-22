---
title: Environment Variables
description: Validate variables once with Valibot, keep them server-only, and know which are fixed at build time
order: 5
updated: 2026-12-22
---

Read variables from one validated, server-only module, never from `process.env`.

## Rules

- Parse `process.env` with Valibot in `lib/env.ts` and import `env` everywhere else.
- Import that module in `register()` so a bad value shows when the server starts.
- Prefix with `NEXT_PUBLIC_` only for values any visitor may see. They are inlined into the bundle by `next build`.
- For a value that changes per deployment, `await connection()` under `<Suspense>` before reading it.
- Keep `.env*` files in the project root and out of Git, except `.env.example`: it lists every variable with a placeholder.

## Do / Don't

| Do | Don't |
| --- | --- |
| Write `process.env.NEXT_PUBLIC_ID` in full | Alias `process.env` or use a dynamic key; neither is inlined |
| Pass a runtime value to the client as a prop | Rebuild the image for each environment |
| Use `.env` files | Use `env` in `next.config.ts`; it always reaches the bundle |

## Snippet

```ts
// lib/env.ts
import 'server-only'
import * as v from 'valibot'

const schema = v.object({
	DATABASE_URL: v.pipe(v.string(), v.url()),
	SESSION_SECRET: v.pipe(v.string(), v.minLength(32)),
})

export const env = v.parse(schema, process.env)
```

```ts
// instrumentation.ts
export async function register(): Promise<void> {
	await import('@/lib/env')
}
```

```txt
# .gitignore
.env*
!.env.example
```

## Gotchas

- The scaffold ignores `.env.example`; add line two.
- A throw in `register()` does not stop `next start`: the server answers 500, so add a health check.
- `next build` evaluates page modules, so a page that imports `env` needs the variables at build too.
- A variable read during prerendering keeps its build value until the next render.
- First match wins: `process.env`, `.env.<NODE_ENV>.local`, `.env.local` (skipped in `test`), `.env.<NODE_ENV>`, `.env`.
- Escape a literal `$` in a value as `\$`.

## Sources

- [Environment variables](https://nextjs.org/docs/app/guides/environment-variables)
- [Instrumentation](https://nextjs.org/docs/app/guides/instrumentation)
- [connection](https://nextjs.org/docs/app/api-reference/functions/connection)
