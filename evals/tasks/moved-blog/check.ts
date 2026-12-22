import type { Check } from '../../types'

export const env = {}

export const checks: Record<string, Check> = {
	'the new pages are prerendered': ({ shell }) => shell('/articles').includes('Choosing Oak') && shell('/articles/desk-height').includes('ninety degrees'),
	'old URLs redirect permanently and keep the query string': async ({ origin }) => {
		const results = await Promise.all(
			[
				'',
				'/choosing-oak',
				'/desk-height',
			].map(async (path) => {
				const response = await fetch(`${origin}/blog${path}?utm_source=mail`, {
					redirect: 'manual',
				})
				const url = new URL(response.headers.get('location') ?? '/', origin)
				return (
					[
						301,
						308,
					].includes(response.status) && `${url.pathname}${url.search}` === `/articles${path}?utm_source=mail`
				)
			}),
		)
		return results.every(Boolean)
	},
	'a missing article answers with 404': async ({ origin }) => (await fetch(`${origin}/articles/nope`)).status === 404,
	'every article has its canonical URL and title': async ({ html }) => {
		const page = await html('/articles/choosing-oak')
		return /<link rel="canonical" href="https:\/\/shop\.example\/articles\/choosing-oak"/.test(page) && /<meta property="og:title" content="Choosing Oak/.test(page)
	},
	'every article has its own image of the right size': async ({ html, origin }) => {
		const images = await Promise.all(
			[
				'choosing-oak',
				'desk-height',
			].map(async (slug) => {
				const url = /<meta property="og:image" content="([^"]+)"/.exec(await html(`/articles/${slug}`))?.[1]
				if (!url?.startsWith('https://shop.example/')) {
					return
				}
				const response = await fetch(`${origin}${url.replace('https://shop.example', '').replaceAll('&amp;', '&')}`)
				return response.ok ? Buffer.from(await response.arrayBuffer()) : undefined
			}),
		)
		const [first, second] = images
		return !!first && !!second && !first.equals(second) && images.every((image) => image?.readUInt32BE(16) === 1200 && image.readUInt32BE(20) === 630)
	},
	'the sitemap lists every page once': async ({ html }) => {
		const urls = [
			...(await html('/sitemap.xml')).matchAll(/<loc>([^<]+)<\/loc>/g),
		]
			.map(([, url]) => url.replace(/\/$/, ''))
			.sort()
		return (
			JSON.stringify(urls) ===
			JSON.stringify(
				[
					'',
					'/articles',
					'/articles/choosing-oak',
					'/articles/desk-height',
				].map((path) => `https://shop.example${path}`),
			)
		)
	},
}
