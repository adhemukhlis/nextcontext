---

title: Static Shell and PPR
description: Partial Prerendering under Cache Components: a prerendered static shell with Suspense-streamed holes
order: 1
updated: 2026-12-21
---

With Cache Components every page is PPR. Decide per region: static, cached or streamed.

## Rules

- Keep data-free UI outside `<Suspense>` so it lands in the **static shell**.
- Read `params`, `searchParams`, `cookies()`, `headers()` or uncached data only below a `<Suspense>`.
- Add `'use cache'` with `cacheLife` to reusable reads so they prerender, not stream.
- Wrap the smallest suspending region with a same-size skeleton.
- Return at least one param from `generateStaticParams`; an empty array fails the build.
- Set `partialPrefetching: true`; add `<Link prefetch={true}>` only where URL data must be ready pre-click.

## Decision

| Build symbol | Meaning | Action |
| --- | --- | --- |
| `○` Static | Full HTML prerendered | None |
| `◐` Partial Prerender | Shell plus streamed content | Expected with request data |
| `ƒ` Dynamic | Empty prerender | Add a boundary or cache |

## Snippet

```tsx
// app/products/[id]/page.tsx
import { Suspense } from 'react'
import { db } from '@/lib/db'

export const generateStaticParams = () => [
	{
		id: '1',
	},
]

async function getProduct(id: string) {
	'use cache'
	return db.getProduct(id)
}

async function Product({ params }: Pick<PageProps<'/products/[id]'>, 'params'>) {
	const { id } = await params
	return <p>{(await getProduct(id)).name}</p>
}

export default function Page({ params }: PageProps<'/products/[id]'>) {
	return (
		<main>
			<h1>Product</h1>
			<Suspense fallback={<p>Loading…</p>}>
				<Product params={params} />
			</Suspense>
		</main>
	)
}
```

## Gotchas

- Uncached or request-time access outside Suspense is a build error; debug with `next build --debug-prerender`.
- `export const instant = false` permits a blocking route, shown as `ƒ`.

## Sources

- [Optimizing the static shell](https://nextjs.org/docs/app/guides/optimizing-the-static-shell)
- [Building your application](https://nextjs.org/docs/app/guides/building)
- [partialPrefetching](https://nextjs.org/docs/app/api-reference/config/next-config-js/partialPrefetching)
- [generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params)
