---

title: Sitemap, Robots and OG Images
description: File-based metadata routes (sitemap.ts, robots.ts, manifest.ts, opengraph-image.tsx, icon, generateSitemaps)
order: 2
updated: 2026-12-26
---

Decides which metadata files to generate in code and how to keep them prerendered.

## Rules

- Put `robots.ts` and `favicon.ico` in the root of `app/`; `icon` and `opengraph-image` work in any segment.
- Return `MetadataRoute.Sitemap` from `app/sitemap.ts` and `MetadataRoute.Robots` from `app/robots.ts`.
- Add `app/manifest.ts`, returning `MetadataRoute.Manifest`, to set the name, icons and colors of the installed app.
- Mark a sitemap that uses `new Date()` or fetched data with **'use cache'** and `cacheLife`, or it renders per request.
- Generate OG images with `ImageResponse` from `next/og` and export `alt`, `size`, and `contentType`.
- Split sitemaps beyond 50,000 URLs with `generateSitemaps`; each `id` is served at `/<segment>/sitemap/<id>.xml`.
- Read fonts and assets once at module scope.

## Decision

| If you need | Use |
| --- | --- |
| Fixed content | Static `.xml`, `.txt`, `.png` files |
| Data-driven output | `.ts`/`.tsx` route plus `'use cache'` |
| A huge sitemap | `generateSitemaps` |

## Snippet

```tsx
// app/sitemap.ts
import type { MetadataRoute } from 'next'
import { cacheLife } from 'next/cache'
import { getPosts } from '@/lib/posts'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	'use cache'
	cacheLife('days')
	const posts = await getPosts()
	return posts.map((p) => ({
		url: `https://acme.com/blog/${p.slug}`,
		lastModified: p.updatedAt,
	}))
}
```

## Gotchas

- No build warning for a dynamic sitemap; check the route table.
- Page `openGraph.images` overrides a colocated `opengraph-image` file, even when set to `[]`.
- `ImageResponse` supports flexbox only (no grid), ttf/otf/woff fonts, and a 500KB bundle.
- `params` and the sitemap `id` are Promises; await them.

## Sources

- [sitemap.xml](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap)
- [robots.txt](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots)
- [manifest.json](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/manifest)
- [opengraph-image](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/opengraph-image)
- [App icons](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/app-icons)
- [ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response)
