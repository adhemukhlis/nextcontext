import { cacheLife } from 'next/cache'
import { listProducts } from '@/lib/products'

async function getProducts() {
	'use cache'
	cacheLife('days')
	return listProducts()
}

export default async function HomePage() {
	const products = await getProducts()
	return (
		<main>
			<h1>Shop</h1>
			<ul>
				{products.map((product) => (
					<li key={product.slug}>{product.name}</li>
				))}
			</ul>
		</main>
	)
}
