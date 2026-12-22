---

title: Metadata and SEO
description: Static metadata vs generateMetadata, title templates, metadataBase, canonicals, JSON-LD under Cache Components
order: 1
updated: 2026-12-21
---

Decides where page metadata lives and how it stays prerenderable under Cache Components.

## Rules

- Export a static **metadata** object when values are known at build time.
- Set `metadataBase` once in the root layout so relative URLs resolve.
- Define `title.template` plus the required `title.default` in a layout; it applies to child segments only.
- Set a canonical per page with `alternates.canonical`.
- Render JSON-LD as a native `<script type="application/ld+json">` in the page, escaping `<` as `\u003c`.

## Decision

| If metadata needs | Use |
| --- | --- |
| Nothing dynamic | `export const metadata` |
| Fetched data | `generateMetadata` + `'use cache'` data |
| Cookies, headers, searchParams | `generateMetadata` + a dynamic marker in the page |

## Snippet

```tsx
// app/blog/[slug]/page.tsx
import type { Metadata } from 'next'
import { getPost } from '@/lib/posts'

export async function generateMetadata({ params }: PageProps<'/blog/[slug]'>): Promise<Metadata> {
	const { slug } = await params
	const post = await getPost(slug)
	return {
		title: post.title,
		alternates: {
			canonical: `/blog/${slug}`,
		},
	}
}

export default async function Page({ params }: PageProps<'/blog/[slug]'>) {
	const post = await getPost((await params).slug)
	const ld = {
		'@context': 'https://schema.org',
		'@type': 'Article',
		headline: post.title,
	}
	return (
		<script
			type="application/ld+json"
			dangerouslySetInnerHTML={{
				__html: JSON.stringify(ld).replace(/</g, '\\u003c'),
			}}
		/>
	)
}
```

## Gotchas

- One segment cannot export both `metadata` and `generateMetadata`.
- Metadata needing runtime data on an otherwise prerenderable page fails the build; cache it or add a Suspense-wrapped `connection()` marker.
- Streamed metadata lands in `<body>`; HTML-limited bots (see `htmlLimitedBots`) get it blocking in `<head>`.
- With `'use cache'`, return `metadataBase` as a string: `URL` objects are not serializable.

## Sources

- [generateMetadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata)
- [JSON-LD](https://nextjs.org/docs/app/guides/json-ld)
