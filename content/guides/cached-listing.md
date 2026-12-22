---
title: Cached Listing With Tags
description: Build a product list and detail pages that are prerendered, filter by URL, and refresh when another system changes a price
order: 2
updated: 2026-12-22
---

A catalog at `/products` with a category filter, a page per product, and an endpoint where another system updates prices. A change refreshes only the pages that show it.

## Applies

- [Cache Lifetimes and Tags](/caching/cache-life-tags): one tag for the list, one per item
- [Streaming and Suspense](/data/streaming-suspense): only the filtered part waits for the URL
- [Dynamic Routes](/routing/dynamic-routes): known products are built ahead
- [Route Handlers](/endpoints/route-handlers): authenticate and validate outside callers
- [Revalidation After Writes](/mutations/revalidation): invalidate after the write

## Steps

### 1. Cache the reads, tag them for the write

The store is in memory so the guide runs as is. Replace the function bodies with your database.

Until then, expect one oddity: Next.js saves refreshed pages in `.next`, so after a restart a product page can show a price that the store has lost. Run `next build` again to reset it. No config option is needed; a database ends the problem.

```ts
// src/lib/products.ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'

export type Product = { slug: string; name: string; category: string; price: number }

const store = globalThis as typeof globalThis & { products?: Product[] }
store.products ??= [
	{ slug: 'desk-lamp', name: 'Desk Lamp', category: 'lighting', price: 40 },
	{ slug: 'oak-chair', name: 'Oak Chair', category: 'seating', price: 120 },
]
const products = store.products

export async function getProducts(): Promise<Product[]> {
	'use cache'
	cacheLife('days')
	cacheTag('products')
	return products.map((product) => ({ ...product }))
}

export async function getProduct(slug: string): Promise<Product | null> {
	'use cache'
	cacheLife('days')
	cacheTag(`product-${slug}`)
	return products.find((product) => product.slug === slug) ?? null
}

export async function setPrice(slug: string, price: number): Promise<boolean> {
	const product = products.find((item) => item.slug === slug)
	if (product) product.price = price
	return !!product
}
```

### 2. Stream only the filtered list

`searchParams` is read inside `<Suspense>`, so the rest is static. Filtering the cached list keeps one cache entry instead of one per query string.

```tsx
// src/app/products/page.tsx
import Link from 'next/link'
import { Suspense } from 'react'
import { getProducts } from '@/lib/products'

async function ProductList({ searchParams }: Pick<PageProps<'/products'>, 'searchParams'>) {
	const { category } = await searchParams
	const products = (await getProducts()).filter((product) => !category || product.category === category)
	if (products.length === 0) return <p>No products in this category.</p>
	return (
		<ul>
			{products.map(({ slug, name, price }) => (
				<li key={slug}><Link href={`/products/${slug}`}>{name}</Link> ${price}</li>
			))}
		</ul>
	)
}

export default function Page({ searchParams }: PageProps<'/products'>) {
	return (
		<main>
			<h1>Products</h1>
			<nav aria-label="Category">
				<Link href="/products">All</Link> <Link href="/products?category=seating">Seating</Link>
			</nav>
			<Suspense fallback={<p>Loading products…</p>}>
				<ProductList searchParams={searchParams} />
			</Suspense>
		</main>
	)
}
```

### 3. Prerender each product

```tsx
// src/app/products/[slug]/page.tsx
import { notFound } from 'next/navigation'
import { getProduct, getProducts } from '@/lib/products'

export async function generateStaticParams() {
	return (await getProducts()).map(({ slug }) => ({ slug }))
}

export default async function Page({ params }: PageProps<'/products/[slug]'>) {
	const product = await getProduct((await params).slug)
	if (!product) notFound()
	return (
		<main>
			<h1>{product.name}</h1>
			<p>${product.price}</p>
		</main>
	)
}
```

### 4. Accept price changes

Invalidate the item and the list. `'max'` serves the old price once more while the new page is built.

```ts
// src/app/api/products/[slug]/route.ts
import { createHash, timingSafeEqual } from 'node:crypto'
import { revalidateTag } from 'next/cache'
import * as v from 'valibot'
import { setPrice } from '@/lib/products'

const Input = v.object({ price: v.pipe(v.number(), v.minValue(0)) })
function hash(value: string) {
	return createHash('sha256').update(value).digest()
}

function isAuthorized(request: Request): boolean {
	const token = process.env.CATALOG_TOKEN
	return !!token && timingSafeEqual(hash(request.headers.get('authorization') ?? ''), hash(`Bearer ${token}`))
}

export async function PATCH(request: Request, { params }: RouteContext<'/api/products/[slug]'>) {
	if (!isAuthorized(request)) return new Response(null, { status: 401 })
	const input = v.safeParse(Input, await request.json().catch(() => null))
	if (!input.success) return new Response(null, { status: 400 })
	const { slug } = await params
	if (!(await setPrice(slug, input.output.price))) return new Response(null, { status: 404 })
	revalidateTag(`product-${slug}`, 'max')
	revalidateTag('products', 'max')
	return new Response(null, { status: 204 })
}
```

## Check

- `next build` marks `/products` ◐, each known product ○, and only the API route ƒ.
- `/products?category=seating` lists only the chair.
- After a `PATCH`, the second visit to the product and to the list shows the new price.
- A wrong token gets 401, a bad body 400, an unknown product 404.

## Before production

- If an old price must never be served, pass `{ expire: 0 }` instead of `'max'`.
- With several instances, share the cache and its tags; see [Self-Hosting with Docker](/operate/self-hosting-docker).
- Edits from your own UI belong in a Server Action with `updateTag`; see [Form With a Server Action](/guides/form-server-action).

## Sources

- [Caching](https://nextjs.org/docs/app/getting-started/caching)
- [Revalidating](https://nextjs.org/docs/app/getting-started/revalidating)
- [generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params)
- [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
