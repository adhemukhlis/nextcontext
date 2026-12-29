---
title: Project Structure
description: Keep app/ for routes, colocate route-only code, share the rest from components/ and lib/, and name files in kebab-case
order: 2
updated: 2026-12-29
---

Use this structure; Next.js prescribes none. All special file names: [File Conventions](/routing/file-conventions).

## Outline

```txt
public/                   static files
src/
  app/                    routes only
    layout.tsx            root layout, <html>
    page.tsx              /
    favicon.ico, robots.ts
    (shop)/               shares a layout, not in the URL
      layout.tsx
      products/
        page.tsx          /products
        [productId]/page.tsx
        actions.ts        Server Actions of this route
        _components/      route UI
        _lib/
    api/health/route.ts   endpoint
  components/             shared UI
  lib/                    data access, auth, env.ts; server-only
  proxy.ts                runs before routes
  instrumentation.ts      startup, errors
.env.example              committed; .env* is not
next.config.ts
package.json, bun.lock, tsconfig.json, biome.jsonc, bunfig.toml
```

## Rules

- Keep application code in `src/`, and `public/`, `.env*` and config files in the root.
- Put code that one route uses beside its `page.tsx`. Move it to `src/components/` or `src/lib/` when a second route needs it.
- Start a folder with `_` to keep it out of the URLs.
- Name folders and files in lower-kebab-case: `product-card.tsx` exports `ProductCard`.
- Use camelCase only where the name becomes code: `[productId]`, `@slotName`.
- Import across folders with `@/`; use relative paths only inside one route folder.

## Gotchas

- macOS ignores case in file names, Linux does not: mixed case can fail only in CI.
- `src/app` is ignored when a root `app/` or `pages/` exists.
- Files in `public/` get `max-age=0`; import images for hashed names.
- For several root layouts, put a `layout.tsx` with `<html>` in each group and none in `app/`.
- Other pages omit `src/` from paths.

## Sources

- [Project structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [src folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder)
- [public folder](https://nextjs.org/docs/app/api-reference/file-conventions/public-folder)
