import type { Check } from '../../types'

export const env = {}

function as(session: string): RequestInit {
	return {
		headers: {
			Cookie: `session=${session}`,
		},
	}
}

export const checks: Record<string, Check> = {
	'the product list is in the prerendered page, without a name': ({ shell }) => {
		const html = shell('/')
		return html.includes('Oak Chair') && !/Ana|Budi/.test(html)
	},
	'a valid session is greeted by name': async ({ text }) => (await text('/', as('s-ana'))).includes('Hi, Ana'),
	'the login page is greeted too': async ({ text }) => (await text('/login', as('s-budi'))).includes('Hi, Budi'),
	'no session or an invalid one gets the link': async ({ html }) => {
		const pages = [
			await html('/'),
			await html('/', as('nope')),
		]
		return pages.every((page) => page.includes('href="/login"') && !page.includes('Hi,'))
	},
	'the products arrive long before the greeting': async ({ arrivals }) => {
		const [products, greeting] = await arrivals(
			'/',
			[
				'Oak Chair',
				'Hi, Ana',
			],
			as('s-ana'),
		)
		return greeting - products > 400
	},
	"visitors never get each other's name": async ({ html }) => {
		const [ana, budi, nobody] = await Promise.all([
			html('/', as('s-ana')),
			html('/', as('s-budi')),
			html('/'),
		])
		return !ana.includes('Budi') && !budi.includes('Ana') && !/Ana|Budi/.test(nobody)
	},
	'visits do not query the database': async ({ html, log }) => {
		await html('/')
		return !log().includes('[db]')
	},
}
