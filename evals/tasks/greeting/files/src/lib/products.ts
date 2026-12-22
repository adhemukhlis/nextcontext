import 'server-only'

export type Product = { slug: string; name: string }

async function query(name: string): Promise<void> {
	console.info(`[db] ${name}`)
	await new Promise((resolve) => setTimeout(resolve, 300))
}

export async function listProducts(): Promise<Product[]> {
	await query('listProducts')
	return [
		{ slug: 'desk-lamp', name: 'Desk Lamp' },
		{ slug: 'oak-chair', name: 'Oak Chair' },
	]
}
