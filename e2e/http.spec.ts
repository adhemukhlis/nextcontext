import { expect, test } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { legacyModules, legacyPages } from '@/lib/legacy-urls'
import { setupFiles } from '@/lib/setup-files'

const markdown = {
	accept: 'text/markdown',
}
const page = '/caching/cache-life-tags'

test.describe('Markdown', () => {
	for (const [path, headers] of [
		[
			`${page}.md`,
			{},
		],
		[
			page,
			markdown,
		],
		[
			'/caching',
			markdown,
		],
		[
			'/',
			markdown,
		],
	] as const) {
		test(`${path} answers with Markdown ${headers === markdown ? 'for Accept: text/markdown' : 'at its .md URL'}`, async ({ request }) => {
			const response = await request.get(path, {
				headers,
			})
			expect(response.status()).toBe(200)
			expect(response.headers()['content-type']).toContain('text/markdown')
			expect(response.headers().vary).toContain('Accept')
			expect(await response.text()).toMatch(/^# /)
		})
	}

	test('search answers with Markdown and requires a query', async ({ request }) => {
		const found = await request.get('/.well-known/search?q=cache')
		expect(found.headers()['content-type']).toContain('text/markdown')
		expect(await found.text()).toMatch(/^# Search results/)
		expect((await request.get('/.well-known/search')).status()).toBe(400)
	})
})

test('setup files answer with their raw text, also when Markdown is accepted', async ({ request }) => {
	for (const [name, file] of Object.entries(setupFiles)) {
		for (const headers of [
			{},
			markdown,
		]) {
			const response = await request.get(`/assets/${name}`, {
				headers,
			})
			expect(response.status(), name).toBe(200)
			expect(response.headers()['content-type'], name).toContain('text/plain')
			expect(await response.text(), name).toBe(readFileSync(`src/assets/${file}`, 'utf8'))
		}
	}
	expect(await (await request.get('/foundations/project-setup.md')).text()).toMatch(/\]\(https?:[^)]+\/assets\/package-json\)/)
})

test.describe('status codes', () => {
	for (const path of [
		'/nope',
		'/caching/nope',
		'/caching/nope.md',
		`${page}/extra`,
	]) {
		test(`${path} is a 404`, async ({ request }) => {
			expect((await request.get(path)).status()).toBe(404)
		})
	}

	test('URLs from before the modules redirect with a 308', async ({ request }) => {
		const redirects = [
			...Object.entries(legacyPages).flatMap(([from, to]) => [
				[
					from,
					to,
				],
				[
					`${from}.md`,
					`${to}.md`,
				],
			]),
			...legacyModules.map((from) => [
				from,
				'',
			]),
		]
		for (const [from, to] of redirects) {
			const response = await request.get(`/${from}`, {
				maxRedirects: 0,
			})
			expect(response.status(), from).toBe(308)
			expect(response.headers().location, from).toBe(`/${to}`)
		}
	})
})

test('HTML carries the security headers and points to its Markdown', async ({ request }) => {
	const headers = (await request.get(page)).headers()
	expect(headers['content-security-policy']).toContain("default-src 'self'")
	expect(headers['strict-transport-security']).toContain('max-age=63072000')
	expect(headers['x-content-type-options']).toBe('nosniff')
	expect(headers['x-powered-by']).toBeUndefined()
	expect(headers.link).toContain(`<${page}.md>; rel="alternate"`)
})

test('MCP answers a POST and refuses other methods and origins', async ({ request }) => {
	const data = {
		id: 1,
		jsonrpc: '2.0',
		method: 'tools/list',
	}
	const response = await request.post('/mcp', {
		data,
	})
	expect(response.status()).toBe(200)
	expect((await response.json()).result.tools).toHaveLength(2)
	expect((await request.get('/mcp')).status()).toBe(405)
	const foreign = await request.post('/mcp', {
		data,
		headers: {
			origin: 'https://example.com',
		},
	})
	expect(foreign.status()).toBe(403)
})

test.describe('discovery', () => {
	for (const [path, type] of [
		[
			'/.well-known/ai-catalog.json',
			'application/ai-catalog+json',
		],
		[
			'/.well-known/ard.json',
			'application/ai-catalog+json',
		],
		[
			'/.well-known/api-catalog',
			'application/linkset+json',
		],
		[
			'/mcp/server-card',
			'application/mcp-server-card+json',
		],
		[
			'/openapi.json',
			'application/vnd.oai.openapi+json',
		],
	]) {
		test(`${path} is ${type}`, async ({ request }) => {
			const response = await request.get(path)
			expect(response.status()).toBe(200)
			expect(response.headers()['content-type']).toContain(type)
			await response.json()
		})
	}

	test('the catalog lists only URLs that answer', async ({ request }) => {
		const { entries } = await (await request.get('/.well-known/ai-catalog.json')).json()
		for (const { url } of entries) {
			expect((await request.get(url)).status(), url).toBe(200)
		}
	})

	test('the skill matches its digest', async ({ request }) => {
		const { skills } = await (await request.get('/.well-known/agent-skills/index.json')).json()
		const archive = await (await request.get(skills[0].url)).body()
		expect(skills[0].digest).toBe(`sha256:${createHash('sha256').update(archive).digest('hex')}`)
	})
})

test('a page references an Open Graph image that exists', async ({ page: tab, request }) => {
	await tab.goto(page)
	const image = await tab.locator('meta[property="og:image"]').getAttribute('content')
	expect(image).toContain(`${page}/opengraph-image`)
	const response = await request.get(image ?? '')
	expect(response.headers()['content-type']).toBe('image/png')
})
