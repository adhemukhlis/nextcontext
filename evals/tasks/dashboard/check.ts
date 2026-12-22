import type { Check } from '../../types'

export const env = {
	STOCK_DOWN: '1',
}

export const checks: Record<string, Check> = {
	'the heading is prerendered, without figures': ({ shell }) => shell('/dashboard').includes('Dashboard') && !/Sales:\s*\d/.test(shell('/dashboard').replace(/<[^>]+>/g, ' ')),
	'each figure arrives on its own': async ({ arrivals }) => {
		const [heading, sales, visitors] = await arrivals('/dashboard', [
			'Dashboard',
			/Sales:\s*\d+/,
			/Visitors:\s*57/,
		])
		return sales - heading > 150 && visitors - sales > 400
	},
	'the page takes no longer than its slowest source': async ({ html }) => {
		await html('/dashboard')
		const start = performance.now()
		await html('/dashboard')
		return performance.now() - start < 1300
	},
	'a failed source reads Unavailable in the HTML': async ({ text }) => /Stock:\s*Unavailable/.test(await text('/dashboard')),
	'the other figures survive the failure': async ({ origin, text }) => {
		const page = await text('/dashboard')
		return /Sales:\s*\d+/.test(page) && /Visitors:\s*57/.test(page) && (await fetch(`${origin}/dashboard`)).status === 200
	},
	'every visit loads the figures again': async ({ text }) => {
		async function sales(): Promise<number> {
			return Number(/Sales:\s*(\d+)/.exec(await text('/dashboard'))?.[1])
		}
		const [first, second] = [
			await sales(),
			await sales(),
		]
		return second > first
	},
}
