---
title: Project Structure
description: Where each file goes, with routes grouped by access in app/, route code beside its page, and shared code in components/ and lib/
order: 2
updated: 2026-12-29
---

Next.js fixes the names of its special files and folders and leaves the rest to you. Use this structure for the rest. [File Conventions](/routing/file-conventions) lists the special files.

## Outline

```txt
public/                   static files
src/
  app/                    routes only
    global-error.tsx
    layout.tsx            root layout, <html>
    page.tsx              path:/
    icon.tsx
    robots.ts
    manifest.ts
    (public)/             no sign-in needed
      layout.tsx
      sign-in/
        loading.tsx
        page.tsx          path:/sign-in
        actions.ts        Server Actions of this route
        _components/      route UI
        _lib/
    (protected)/          sign-in needed
      layout.tsx          sidebar, top bar
      home/
        loading.tsx
        page.tsx          path:/home
      user/
        loading.tsx
        page.tsx          path:/user
        [userId]/
          page.tsx        path:/user/<userId>
          not-found.tsx
    api/health/route.ts   endpoint
  components/             shared UI
  lib/                    data access, auth, env.ts; server-only
  proxy.ts                runs before routes
  instrumentation.ts      startup, errors
.env.example              committed; .env* is not
next.config.ts
package.json
tsconfig.json
biome.jsonc
bunfig.toml
```

## Rules

- Keep application code in `src/`, and `public/`, `.env*` and config files in the root.
- Group routes by access, `(public)` and `(protected)`. This is our convention, not a Next.js one; a group shares a layout and stays out of the URL.
- Put code that one route uses beside its `page.tsx`: `actions.ts`, `_components/` and `_lib/`. Move it to `src/components/` or `src/lib/` when a second route needs it.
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
