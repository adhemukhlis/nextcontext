---
title: Project Structure
description: Keep app/ for routes, colocate route-only code in private folders, and share the rest from components/ and lib/
order: 2
updated: 2026-12-22
---

Next.js does not prescribe a layout. Use this one, so every file has one obvious place.

## Rules

- Put all application code in `src/`. Keep `public/`, `.env*` and config files in the project root.
- Use `src/app/` for routes only: special files, plus code that a single route uses.
- Put code used by one route in `_components/` or `_lib/` beside its `page.tsx`.
- Move code to `src/components/` or `src/lib/` when a second route needs it.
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
| Other static files | `public/` |

## Snippet

```txt
public/
src/
  app/
    layout.tsx
    (shop)/
      layout.tsx
      products/
        _components/filters.tsx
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

- `src/app` is ignored when a root `app/` or `pages/` folder exists.
- Files in `public/` are served with `max-age=0`; import images instead, so they get hashed names.
- For a URL segment that starts with an underscore, name the folder `%5Fname`.
- Two root layouts need one `layout.tsx` with `<html>` per group and none at the top of `app/`.
- Paths on the other pages start at `app/` or `lib/`; prefix them with `src/`.

## Sources

- [Project structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [src folder](https://nextjs.org/docs/app/api-reference/file-conventions/src-folder)
- [public folder](https://nextjs.org/docs/app/api-reference/file-conventions/public-folder)
