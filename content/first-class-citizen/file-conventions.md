---

title: File Conventions
description: Use App Router special files for routing, loading, errors, and 404s
order: 1
updated: 2026-12-20
---

Folders are URL segments; special files supply each segment's UI. Use them before custom code.

## Rules

- Only `page.tsx` or `route.ts` makes a route public; colocated files stay private.
- Use `layout` for persistent UI; use **template** only when children must remount on navigation.
- Add `loading.tsx` for a Suspense fallback and `error.tsx` (`'use client'`) for an error boundary.
- Call `notFound()` for missing data, styled by `not-found.tsx`; `global-error.tsx` needs its own `<html>`/`<body>`.
- Await `params`/`searchParams`; type props with the global `PageProps<'/route'>` and `LayoutProps<'/route'>`.
- Group with `(group)` (no URL change); opt out of routing with `_private` folders.
- With Cache Components, **generateStaticParams** must return at least one entry.

## Decision

| If you need | Use |
| --- | --- |
| One / many / zero-or-more params | `[slug]` / `[...slug]` / `[[...slug]]` |
| Independent panes in one layout | `@slot` folders, each with `default.tsx` |
| Modal with its own URL | Intercepting `(.)`, `(..)`, `(...)` folders |

## Snippet

```tsx
// app/blog/[slug]/page.tsx
import { notFound } from 'next/navigation'
import { getPost, getSlugs } from '@/lib/posts'

export async function generateStaticParams() {
	return (await getSlugs()).map((slug) => ({
		slug,
	}))
}

export default async function Page({ params }: PageProps<'/blog/[slug]'>) {
	const { slug } = await params
	const post = await getPost(slug)
	if (!post) notFound()
	return <h1>{post.title}</h1>
}
```

## Gotchas

- `route.ts` and `page.tsx` in one segment conflict.
- A named slot without `default.tsx` errors on hard reload.
- `error.tsx` gets `error` and `retry`, and sits below its segment's layout.

## Sources

- [Project structure](https://nextjs.org/docs/app/getting-started/project-structure)
- [Layouts and Pages](https://nextjs.org/docs/app/getting-started/layouts-and-pages)
- [Error Handling](https://nextjs.org/docs/app/getting-started/error-handling)
- [template.js](https://nextjs.org/docs/app/api-reference/file-conventions/template)
- [generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params)
