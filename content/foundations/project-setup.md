---
title: Project Setup
description: Create a new Next.js app and configure it before you write the first feature
order: 1
updated: 2026-12-29
---

Do this once, at the start. The other pages assume this setup.

## Rules

- Scaffold with the command below.
- Keep the React Compiler; add `useMemo`, `useCallback` or `memo` only for precise control.
- Add the missing options to `next.config.ts`; keep what the scaffold wrote.
- Run scripts as `bun --bun next …`, or `next` runs on Node.js.
- Run Biome, as in [Code Style](/foundations/code-style), and `next typegen && tsc --noEmit` in CI; `next build` does not lint.
- Replace the generated `AGENTS.md` as in [Coding Agents](/quality/coding-agents).
- Commit `bun.lock` and `.env.example`; ignore other `.env*`.
- Set `lang` on `<html>` to the content's language.

## Do / Don't

| Do | Don't |
| --- | --- |
| Configure in `next.config.ts` | Add a custom server, webpack or Babel config |
| Fix type errors | Set `typescript.ignoreBuildErrors` |
| Upgrade with `bunx next upgrade` | Bump `next` alone by hand |

## Snippet

```bash
bun create next-app@latest my-app \
  --app \
  --src-dir \
  --typescript \
  --import-alias "@/*" \
  --react-compiler \
  --cache-components \
  --biome \
  --use-bun
```

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Add
	agentRules: false,
	poweredByHeader: false,
	typedRoutes: true,
	// Already there; keep `turbopack` too.
	cacheComponents: true,
	partialPrefetching: true,
	reactCompiler: true,
}

export default nextConfig
```

## Gotchas

- Next.js requires Node.js 20.9+; Bun is a verified adapter, so test the build on Bun.
- With `typedRoutes`, cast a non-literal `href` with `as Route`.
- `next typegen` loads `next.config.ts`, so CI needs the variables it reads.

## Sources

- [Installation](https://nextjs.org/docs/app/getting-started/installation)
- [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [reactCompiler](https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler)
- [TypeScript](https://nextjs.org/docs/app/api-reference/config/typescript)
- [next CLI](https://nextjs.org/docs/app/api-reference/cli/next)
- [Deploying](https://nextjs.org/docs/app/getting-started/deploying)
