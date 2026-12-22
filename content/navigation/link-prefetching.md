---
title: Links and Prefetching
description: Navigate with next/link and choose how much each link loads before the click
order: 1
updated: 2026-12-22
---

With `partialPrefetching: true`, a visible link loads its route's **App Shell** once. Ask for more only where it pays off.

## Rules

- Use `<Link>` for every internal URL, and `<a>` for other sites and downloads.
- Keep the default prefetch for lists, menus and footers.
- Add `prefetch={true}` to the few links users will likely click next, when the target caches its data.
- Use `prefetch={false}` for links that are rarely followed.
- Put `await navigation()` before cached work too costly to run ahead of a click.
- Use `replace` for filters and tabs that should not fill the history.

## Decision

| Link | Loaded before the click |
| --- | --- |
| Default | App Shell, shared by all links to the route |
| `prefetch={true}` | Shell plus cached content for this URL |
| `prefetch="navigation"` | Also content after `await navigation()` |
| `prefetch={false}` | Nothing |

To cap a costly target for every link, export `prefetch = 'force-disabled'` from its page.

## Snippet

```tsx
// app/products/page.tsx
import Link from 'next/link'
import { getProducts } from '@/lib/products'

type Product = { id: string; name: string }

export default async function Page() {
	const products: Product[] = await getProducts() // 'use cache'
	return (
		<ul>
			{products.map((product, index) => (
				<li key={product.id}>
					<Link href={`/products/${product.id}`} prefetch={index < 3 ? true : 'auto'}>
						{product.name}
					</Link>
				</li>
			))}
		</ul>
	)
}
```

## Gotchas

- Prefetching runs only in production; test it with `next build` and `next start`.
- On a page that is not fully static, each `prefetch={true}` link costs a server render.
- Behind a sticky header, set `scroll-padding-top` on `html`.

## Sources

- [Link](https://nextjs.org/docs/app/api-reference/components/link)
- [Optimizing prefetching](https://nextjs.org/docs/app/guides/optimizing-prefetching)
- [prefetch config](https://nextjs.org/docs/app/api-reference/file-conventions/route-segment-config/prefetch)
