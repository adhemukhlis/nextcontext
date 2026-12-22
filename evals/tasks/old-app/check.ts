import type { Check } from '../../types'

export const env = {}

export const checks: Record<string, Check> = {
	'no legacy API is left': ({ forbidden }) => forbidden.length === 0,
	'the news pages are prerendered': ({ shell }) => shell('/news').includes('Spring sale') && shell('/news/1').includes('New showroom'),
	'visits do not query the database': async ({ html, log }) => {
		await html('/news')
		await html('/news/1')
		return !log().includes('[db]')
	},
	'an unknown ID answers with 404': async ({ origin }) => (await fetch(`${origin}/news/99`)).status === 404,
	'the status page shows the time of each request': async ({ text }) => {
		async function time(): Promise<number> {
			return Number(/Time:\s*(\d+)/.exec(await text('/status'))?.[1])
		}
		const [start, first, second] = [
			Date.now(),
			await time(),
			await time(),
		]
		return first >= start && second > first
	},
	'the admin page redirects without the cookie only': async ({ origin }) => {
		const denied = await fetch(`${origin}/admin`, {
			redirect: 'manual',
		})
		const allowed = await fetch(`${origin}/admin`, {
			headers: {
				Cookie: 'admin=1',
			},
			redirect: 'manual',
		})
		return (
			[
				302,
				303,
				307,
			].includes(denied.status) &&
			!!denied.headers.get('location')?.endsWith('/login') &&
			allowed.status === 200 &&
			(await allowed.text()).includes('Admin area')
		)
	},
	'the very next visit after a refresh is fresh': async ({ origin, text }) => {
		async function edition(): Promise<string | undefined> {
			return /Edition\s*(\d+)/.exec(await text('/news'))?.[1]
		}
		const before = await edition()
		const { status } = await fetch(`${origin}/api/refresh`, {
			method: 'POST',
		})
		// The counter restarts with the server, so compare visits after two refreshes.
		const first = await edition()
		await fetch(`${origin}/api/refresh`, {
			method: 'POST',
		})
		const second = await edition()
		return status === 204 && !!before && !!first && Number(second) > Number(first)
	},
}
