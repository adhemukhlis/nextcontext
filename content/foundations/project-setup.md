---
title: Project Setup
description: Scaffold with Bun, TypeScript strict, Biome and src/, and the baseline next.config.ts
order: 1
updated: 2026-12-22
---

One command and one config file start a project.

## Rules

- Scaffold with the command below; its defaults include the App Router, Turbopack, strict TypeScript, the `@/*` alias and Cache Components.
- Set `cacheComponents`, `partialPrefetching` and `typedRoutes` in `next.config.ts`; the scaffold omits `typedRoutes`.
- Run scripts as `bun --bun next …`; without `--bun`, the `next` binary starts on Node.js.
- Run Biome and `next typegen && tsc --noEmit` in CI. `next build` checks types but does not lint.
- Declare functions with `function`, so they stand out from variables. Use arrows only for callbacks and typed variables.
- Commit `bun.lock`; ignore `.next`, `.env*` and `next-env.d.ts`.
- Set `lang` on `<html>` in the root layout, for screen readers.

## Do / Don't

| Do | Don't |
| --- | --- |
| Configure in `next.config.ts` | Add a custom server, webpack or Babel config |
| `function total() {}` | `const total = () => {}` |
| Fix type errors | Set `typescript.ignoreBuildErrors` |
| Upgrade with `bunx next upgrade` | Stay behind on security patches |

## Snippet

```bash
bun create next-app@latest my-app --yes --biome --no-tailwind \
  --src-dir --use-bun --no-agent-feedback
```

```ts
// next.config.ts
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	cacheComponents: true,
	partialPrefetching: true,
	poweredByHeader: false,
	typedRoutes: true,
}

export default nextConfig
```

## Gotchas

- Next.js requires Node.js 20.9+ and lists Bun as a verified adapter. Test the production build on Bun.
- With `typedRoutes`, cast a non-literal `href` with `as Route`.
- `next typegen` loads `next.config.ts`, so variables it reads must exist in CI.
- Browser support starts at Chrome, Edge and Firefox 111, Safari 16.4.

## Sources

- [Installation](https://nextjs.org/docs/app/getting-started/installation)
- [create-next-app](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [TypeScript](https://nextjs.org/docs/app/api-reference/config/typescript)
- [next CLI](https://nextjs.org/docs/app/api-reference/cli/next)
- [Deploying](https://nextjs.org/docs/app/getting-started/deploying)
