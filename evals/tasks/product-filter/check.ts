import type { Check } from '../../types'

export const env = {}

export const checks: Record<string, Check> = {
	'the heading and category links are prerendered': ({ shell }) => shell('/products').includes('Products') && shell('/products').includes('category=storage'),
	'the heading arrives before the results': async ({ arrivals }) => {
		const [links, results] = await arrivals('/products?category=storage', [
			'Products',
			'Shelf No. 4.',
		])
		return results - links > 150
	},
	'pages and categories combine': async ({ text }) => {
		const [first, second, lamps] = [
			await text('/products'),
			await text('/products?page=3'),
			await text('/products?category=lighting&page=2'),
		]
		return (
			first.includes('Page 1 of 3') &&
			first.includes('Lamp No. 10.') &&
			!first.includes('Lamp No. 11.') &&
			second.includes('Page 3 of 3') &&
			second.includes('Shelf No. 4.') &&
			lamps.includes('Page 2 of 2') &&
			lamps.includes('Lamp No. 12.') &&
			!lamps.includes('Chair')
		)
	},
	'Next and Previous exist only where such a page does, and keep the category': async ({ html }) => {
		const [first, last] = [
			await html('/products?category=lighting'),
			await html('/products?category=lighting&page=2'),
		]
		function link(page: string, label: string): string | undefined {
			return new RegExp(`<a[^>]*href="([^"]*)"[^>]*>(?:<[^>]*>|\\s|[←→«»‹›])*${label}`).exec(page)?.[1]
		}
		return !!link(first, 'Next')?.includes('category=lighting') && !link(first, 'Previous') && !!link(last, 'Previous')?.includes('category=lighting') && !link(last, 'Next')
	},
	'broken values fall back instead of failing': async ({ html, text }) => {
		const paths = [
			'page=abc',
			'page=-1',
			'page=0',
			'page=1.5',
			'page=999',
			'page=2&page=3',
			'page=1e3',
			'category=nope',
			'category=constructor',
		].map((query) => `/products?${query}`)
		const pages = await Promise.all(paths.map((path) => text(path)))
		const raw = await Promise.all(paths.map((path) => html(path)))
		return pages.every((page) => page.includes('Page 1 of 3')) && raw.every((page) => !page.includes('data-dgst'))
	},
	'a repeated visit does not query the database': async ({ html, queries }) => {
		await html('/products?category=seating')
		const before = queries()
		await html('/products?category=seating')
		return queries() === before
	},
}
