---
title: Dependencies
description: Which packages to allow, how server and client bundling treats them, and when to change the default
order: 6
updated: 2026-12-22
---

Start from `next`, `react` and `react-dom`. Add a package only when the platform has no answer.

## Rules

- Check Next.js, React and Web Platform APIs first: `fetch`, `FormData`, `URL`, Web Crypto, `Intl`.
- Use **Valibot** for validation and **date-fns** for date arithmetic; format dates with `Intl.DateTimeFormat`.
- Run heavy libraries (highlighting, Markdown, charts to SVG) in Server Components, so the client gets only markup.
- Import `server-only` without installing it; Next.js resolves it itself.
- Measure with `bunx next analyze` before and after adding a client dependency.

## Decision

| Package | Setting |
| --- | --- |
| Works when bundled | None; server and client code is bundled for you |
| Needs native Node.js `require`, such as a native addon | `serverExternalPackages` |
| In `node_modules` and ships raw TypeScript or JSX | `transpilePackages` |
| A workspace package in your monorepo | None; Turbopack transpiles it |

## Snippet

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	cacheComponents: true,
	partialPrefetching: true,
	serverExternalPackages: ['@acme/native-pdf'],
	transpilePackages: ['@acme/raw-tsx'],
}

export default nextConfig
```

```ts
// lib/dates.ts
import { addDays } from 'date-fns'

const format = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })

export function dueDate(start: Date): string {
	return format.format(addDays(start, 14))
}
```

## Gotchas

- A package in both lists fails the build.
- Many native packages (`sharp`, `pg`, `bcrypt`, `better-sqlite3`) are external already; check the list first.
- `date-fns` imports are optimized by default, so named imports from the root are fine.
- Set `timeZone` when formatting; the server's zone differs from the visitor's.

## Sources

- [Package bundling](https://nextjs.org/docs/app/guides/package-bundling)
- [serverExternalPackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages)
- [transpilePackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/transpilePackages)
