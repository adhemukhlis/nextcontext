import type { Check } from '../../types'

export const env = {
	CATALOG_TOKEN: 'eval-token',
}

function change(origin: string, slug: string, body: string, token = env.CATALOG_TOKEN): Promise<number> {
	return fetch(`${origin}/api/products/${slug}`, {
		body,
		headers: {
			Authorization: `Bearer ${token}`,
			'Content-Type': 'application/json',
		},
		method: 'PATCH',
	}).then((response) => response.status)
}

export const checks: Record<string, Check> = {
	'the list and the product pages are prerendered': ({ shell }) => shell('/products').includes('Oak Chair') && shell('/products/oak-chair').includes('Oak Chair'),
	'ordinary visits do not query the database': async ({ queries, text }) => {
		await text('/products')
		await text('/products/oak-chair')
		const before = queries()
		await text('/products')
		await text('/products/oak-chair')
		return queries() === before
	},
	'an unknown slug shows a not-found page, not an error': async ({ origin }) => {
		const response = await fetch(`${origin}/products/nope`)
		return response.status < 500 && /not[ -]?found|could not be found|404/i.test(await response.text())
	},
	'a wrong or missing token gets 401': async ({ origin }) =>
		(await change(origin, 'oak-chair', '{"price":1}', 'wrong')) === 401 &&
		(
			await fetch(`${origin}/api/products/oak-chair`, {
				body: '{"price":1}',
				method: 'PATCH',
			})
		).status === 401,
	'invalid bodies get 400': async ({ origin }) => {
		const statuses = await Promise.all(
			[
				'{',
				'{}',
				'{"price":"9"}',
				'{"price":-5}',
			].map((body) => change(origin, 'oak-chair', body)),
		)
		return statuses.every((status) => status === 400)
	},
	'an unknown product gets 404': async ({ origin }) => (await change(origin, 'nope', '{"price":5}')) === 404,
	'the very next visit shows the new price on both pages': async ({ origin, text }) => {
		if ((await change(origin, 'oak-chair', '{"price":321}')) !== 204) {
			return false
		}
		const [list, page] = [
			await text('/products'),
			await text('/products/oak-chair'),
		]
		return [
			list,
			page,
		].every((body) => body.includes('$321') && !body.includes('$120'))
	},
}
