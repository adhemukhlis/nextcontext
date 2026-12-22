---
title: Project Structure
description: Keep app/ for routes, colocate route-only code, share the rest from components/ and lib/, and name files in kebab-case
order: 2
updated: 2026-12-22
---

Next.js prescribes no layout. Use this one.

## Rules

- Put all application code in `src/`. Keep `public/` (static files), `.env*` and config files in the root.
- Use `src/app/` only for routes: special files and code that one route uses.
- Put code used by one route in `_components/` or `_lib/` beside its `page.tsx`.
- Move it to `src/components/` or `src/lib/` when a second route needs it.
- Name folders and files in lower-kebab-case: `product-card.tsx` exports `ProductCard`.
- Use camelCase only where the name becomes code: `[productId]`, `@slotName`.
- Keep `proxy.ts` and `instrumentation.ts` in `src/`, next to `app/`.
- Import across folders with `@/`; use relative paths only inside one route folder.
- Use a `(group)` to share a layout without changing the URL.

## Decision

| Code | Place |
| --- | --- |
| UI for one route | `app/<route>/_components/` |
| Server Actions for one route | `app/<route>/actions.ts` |
| Shared UI | `components/` |
| Data access, auth, `env.ts` | `lib/`, marked `server-only` |
| Icons, Open Graph images, `robots`, `sitemap` | Metadata files in `app/` |

## Snippet

```txt
public/
src/
  app/
    layout.tsx
    (shop)/
      layout.tsx
      products/
        _components/product-filters.tsx
        actions.ts
        page.tsx
  components/button.tsx
  lib/
    dal.ts
    env.ts
  instrumentation.ts
next.config.ts
```

## Gotchas

- macOS ignores case in file names, Linux does not: mixed-case names can fail only in CI.
- `src/app` is ignored when a root `app/` or `pages/` folder exists.
- Files in `public/` get `max-age=0`; import images to get hashed names.
- For a URL segment `_name`, name the folder `%5Fname`.
- For several root layouts, put a `layout.tsx` with `<html>` in each group and none in `app/`.
- Other pages omit `src/` from paths.

## Sources

- [Project structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [src folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder)
- [public folder](https://nextjs.org/docs/app/api-reference/file-conventions/public-folder)
