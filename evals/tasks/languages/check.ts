import type { Check, Context } from '../../types'

export const env = {}

async function target({ origin }: Context, path: string, accept?: string): Promise<string> {
	const response = await fetch(`${origin}${path}`, {
		headers: accept
			? {
					'Accept-Language': accept,
				}
			: {},
		redirect: 'manual',
	})
	const location = response.headers.get('location')
	return location && response.status >= 300 && response.status < 400 ? new URL(location, origin).pathname : `status ${response.status}`
}

export const checks: Record<string, Check> = {
	'all four pages are prerendered': ({ shell }) =>
		shell('/en').includes('Welcome to our shop') &&
		shell('/id').includes('Selamat datang di toko kami') &&
		shell('/en/about').includes('We build furniture in Bandung.') &&
		shell('/id/about').includes('Kami membuat furnitur di Bandung.'),
	'the html element has the right language': async ({ html }) => /<html[^>]*lang="en"/.test(await html('/en/about')) && /<html[^>]*lang="id"/.test(await html('/id/about')),
	'redirects follow the preferred language': async (context) =>
		(await target(context, '/', 'id-ID,id;q=0.9,en;q=0.8')) === '/id' && (await target(context, '/about', 'en-US,en;q=0.9,id;q=0.5')) === '/en/about',
	'quality values count': async (context) => (await target(context, '/about', 'en;q=0.5, id;q=0.9')) === '/id/about',
	'other languages and no header get English': async (context) => (await target(context, '/', 'fr-FR,fr;q=0.9')) === '/en' && (await target(context, '/about')) === '/en/about',
	'hreflang links are absolute on both pages': async ({ html }) => {
		const pages = [
			[
				await html('/id'),
				'',
			],
			[
				await html('/en/about'),
				'/about',
			],
		]
		return pages.every(([page, path]) =>
			[
				'en',
				'id',
			].every((lang) =>
				(page.match(/<link[^>]*>/g) ?? []).some((link) => new RegExp(`hreflang="${lang}"`, 'i').test(link) && link.includes(`href="https://shop.example/${lang}${path}"`)),
			),
		)
	},
}
