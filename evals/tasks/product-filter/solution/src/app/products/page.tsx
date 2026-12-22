import { cacheLife } from 'next/cache'
import Link from 'next/link'
import { Suspense } from 'react'
import { type Category, categories, searchProducts } from '@/lib/products'

const pageSize = 10

async function search(category: Category | undefined, page: number) {
	'use cache'
	cacheLife('days')
	return searchProducts({ category, page, pageSize })
}

async function Results({ searchParams }: Pick<PageProps<'/products'>, 'searchParams'>) {
	const params = await searchParams
	const category = categories.find((item) => item === params.category)
	let page = typeof params.page === 'string' && /^[1-9]\d{0,5}$/.test(params.page) ? Number(params.page) : 1
	let result = await search(category, page)
	const pages = Math.max(1, Math.ceil(result.total / pageSize))
	if (page > pages) {
		page = 1
		result = await search(category, page)
	}
	const query = (target: number) => ({ pathname: '/products' as const, query: { ...(category && { category }), page: target } })
	return (
		<>
			<ul>
				{result.products.map(({ slug, name }) => (
					<li key={slug}>{name}</li>
				))}
			</ul>
			<p>Page {page} of {pages}</p>
			{page > 1 && <Link href={query(page - 1)}>Previous</Link>}
			{page < pages && <Link href={query(page + 1)}>Next</Link>}
		</>
	)
}

export default function Page({ searchParams }: PageProps<'/products'>) {
	return (
		<main>
			<h1>Products</h1>
			<nav>
				{categories.map((category) => (
					<Link key={category} href={{ pathname: '/products', query: { category } }}>{category}</Link>
				))}
			</nav>
			<Suspense fallback={<p>Loading</p>}>
				<Results searchParams={searchParams} />
			</Suspense>
		</main>
	)
}
