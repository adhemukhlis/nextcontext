---
title: Dynamic Routes
description: Read params, prerender known values with generateStaticParams, and share root params without props
order: 2
updated: 2026-12-22
---

Decides which URLs are built ahead and how a page reads its URL values.

## Rules

- Type props with `PageProps<'/blog/[slug]'>` and await `params`.
- Return the popular values from `generateStaticParams`; the rest render on first visit and are then saved.
- Without `generateStaticParams`, read `params` only under `<Suspense>`.
- Treat every param as user input: validate it, and call `notFound()` for unknown records.
- Read a segment above the root layout, such as `[lang]`, with its getter from `next/root-params`.

## Decision

| Segment | Matches | `params` value |
| --- | --- | --- |
| `[slug]` | `/a` | `string` |
| `[...slug]` | `/a`, `/a/b` | `string[]` |
| `[[...slug]]` | `/`, `/a`, `/a/b` | `string[]` or `undefined` |

## Snippet

```tsx
// app/blog/[slug]/page.tsx
import { cacheLife, cacheTag } from 'next/cache'
import { notFound } from 'next/navigation'
import { db } from '@/lib/db'

async function getPost(slug: string) {
	'use cache'
	cacheLife('days')
	cacheTag(`post-${slug}`)
	return db.getPost(slug)
}

export async function generateStaticParams() {
	const posts: { slug: string }[] = await db.getPopularPosts()
	return posts.map(({ slug }) => ({ slug }))
}

export default async function Page({ params }: PageProps<'/blog/[slug]'>) {
	const { slug } = await params
	const post = await getPost(decodeURIComponent(slug))
	if (!post) notFound()
	return <h1>{post.title}</h1>
}
```

## Gotchas

- `params` stay URL-encoded: `/blog/hello%20world` gives `hello%20world`.
- An empty array from `generateStaticParams` fails the build with Cache Components.
- The build only checks code that runs for the listed values. A branch for other values can still fail on its first request.
- A layout can generate only its own and parent segments, not those below it.

## Sources

- [Dynamic segments](https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes)
- [generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params)
- [next/root-params](https://nextjs.org/docs/app/api-reference/functions/next-root-params)
