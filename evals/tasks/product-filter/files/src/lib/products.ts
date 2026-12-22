import 'server-only'

export const categories = ['lighting', 'seating', 'storage'] as const
export type Category = (typeof categories)[number]
export type Product = { slug: string; name: string; category: Category }

// 12 lamps, 9 chairs and 4 shelves.
const make = (count: number, name: string, category: Category): Product[] =>
	Array.from({ length: count }, (_, index) => ({ slug: `${name.toLowerCase()}-${index + 1}`, name: `${name} No. ${index + 1}.`, category }))
const products = [...make(12, 'Lamp', 'lighting'), ...make(9, 'Chair', 'seating'), ...make(4, 'Shelf', 'storage')]

async function query(name: string): Promise<void> {
	console.info(`[db] ${name}`)
	await new Promise((resolve) => setTimeout(resolve, 300))
}

/** `page` starts at 1. */
export async function searchProducts(options: { category?: Category; page: number; pageSize: number }): Promise<{ products: Product[]; total: number }> {
	await query('searchProducts')
	const { category, page, pageSize } = options
	if (!Number.isInteger(page) || page < 1) throw new Error(`Invalid page: ${page}`)
	const matches = products.filter((product) => !category || product.category === category)
	return { products: matches.slice((page - 1) * pageSize, page * pageSize), total: matches.length }
}
