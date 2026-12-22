import 'server-only'

export type Product = {
	slug: string
	name: string
	price: number
}

// Stands for a database that every part of the server shares.
const store = globalThis as typeof globalThis & {
	products?: Product[]
}
store.products ??= [
	{
		slug: 'desk-lamp',
		name: 'Desk Lamp',
		price: 40,
	},
	{
		slug: 'oak-chair',
		name: 'Oak Chair',
		price: 120,
	},
	{
		slug: 'pine-shelf',
		name: 'Pine Shelf',
		price: 75,
	},
]
const products = store.products

async function query(name: string): Promise<void> {
	console.info(`[db] ${name}`)
	await new Promise((resolve) => setTimeout(resolve, 300))
}

export async function listProducts(): Promise<Product[]> {
	await query('listProducts')
	return structuredClone(products)
}

export async function findProduct(slug: string): Promise<Product | undefined> {
	await query('findProduct')
	return structuredClone(products.find((product) => product.slug === slug))
}

/** Returns false when the product does not exist. */
export async function setPrice(slug: string, price: number): Promise<boolean> {
	await query('setPrice')
	const product = products.find((item) => item.slug === slug)
	if (product) product.price = price
	return product !== undefined
}
