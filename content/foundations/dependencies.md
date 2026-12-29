---
title: Dependencies
description: Which packages to allow, what Bun replaces, and how the rest are bundled
order: 6
updated: 2026-12-29
---

Start from `next`, `react` and `react-dom`. Add a package only when the platform has no answer.

## Rules

- Check Next.js, React and Web Platform APIs first (`fetch`, `URL`, Web Crypto, `Intl`), then Bun's built-ins.
- Use **Valibot** for validation and **date-fns** for date arithmetic; format dates with `Intl.DateTimeFormat`.
- Run heavy libraries (highlighting, Markdown, charts) in Server Components, so the client gets only markup.
- Import `server-only` without installing it; Next.js resolves it itself.
- Measure with `bunx next analyze` before and after adding a client dependency.

## Decision

| Need | Built into Bun | Instead of |
| --- | --- | --- |
| PostgreSQL, MySQL | `Bun.sql` | `pg`, `mysql2` |
| SQLite | `bun:sqlite` | `better-sqlite3` |
| Password hashing | `Bun.password` | `bcrypt`, `argon2` |
| Image processing | `Bun.Image` | `sharp` |

For other packages:

| Package | Setting |
| --- | --- |
| Works when bundled | None |
| Has a native addon | `serverExternalPackages` |
| Ships raw TypeScript or JSX | `transpilePackages` |
| Workspace package | None; Turbopack transpiles it |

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

## Gotchas

- A package in both lists fails the build.
- Bun's built-ins exist only when Next.js runs on Bun; add `@types/bun` for types.
- `next/image` still uses the `sharp` that ships with Next.js.
- On Linux, `Bun.Image` cannot read or write AVIF and HEIC; use WebP.
- Set `timeZone` when formatting; the server's zone differs from the visitor's.

## Sources

- [Bun APIs](https://bun.com/docs/runtime/bun-apis)
- [Bun.Image](https://bun.com/docs/runtime/image)
- [Package bundling](https://nextjs.org/docs/app/guides/package-bundling)
- [serverExternalPackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages)
- [transpilePackages](https://nextjs.org/docs/app/api-reference/config/next-config-js/transpilePackages)
