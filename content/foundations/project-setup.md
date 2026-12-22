---
title: Project Setup
description: Scaffold with Bun, TypeScript strict, Biome and src/, and the baseline next.config.ts
order: 1
updated: 2026-12-22
---

One command, one config file.

## Rules

- Scaffold with the command below. Name each yes and no: `--yes` fills gaps from saved preferences.
- Keep the React Compiler on; it replaces manual `useMemo`.
- Add `poweredByHeader` and `typedRoutes` to `next.config.ts`; the scaffold omits them.
- Run scripts as `bun --bun next …`; without `--bun`, `next` runs on Node.js.
- Run Biome and `next typegen && tsc --noEmit` in CI. `next build` checks types but does not lint.
- Use the Biome rules in [Code Style](/foundations/code-style).
- Commit `bun.lock` and `.env.example`; ignore `.next`, `next-env.d.ts` and other `.env*`.
- Set `lang` on `<html>` for screen readers.

## Do / Don't

| Do | Don't |
| --- | --- |
| Configure in `next.config.ts` | Add a custom server, webpack or Babel config |
| Fix type errors | Set `typescript.ignoreBuildErrors` |
| Upgrade with `bunx next upgrade` | Skip security patches |

## Snippet

```bash
bun create next-app@latest my-app --yes \
  --app \
  --src-dir \
  --typescript \
  --import-alias "@/*" \
  --react-compiler \
  --cache-components \
  --biome \
  --use-bun \
  --agents-md \
  --no-eslint \
  --no-tailwind \
  --no-agent-feedback
```

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	cacheComponents: true,
	partialPrefetching: true,
	poweredByHeader: false,
	reactCompiler: true,
	typedRoutes: true,
}

export default nextConfig
```

## Gotchas

- Next.js requires Node.js 20.9+ and lists Bun as a verified adapter.
- With `typedRoutes`, cast a non-literal `href` with `as Route`.
- `next typegen` loads `next.config.ts`, so variables it reads must exist in CI.

## Sources

- [Installation](https://nextjs.org/docs/app/getting-started/installation)
- [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [reactCompiler](https://nextjs.org/docs/app/api-reference/config/next-config-js/reactCompiler)
- [TypeScript](https://nextjs.org/docs/app/api-reference/config/typescript)
- [next CLI](https://nextjs.org/docs/app/api-reference/cli/next)
- [Deploying](https://nextjs.org/docs/app/getting-started/deploying)
