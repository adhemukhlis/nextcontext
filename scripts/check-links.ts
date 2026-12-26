// Checks that every external link in content/ still resolves. Run: bun scripts/check-links.ts
// Network-dependent, so it runs on a schedule in CI rather than on every push.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const contentDir = join(root, 'content')
const concurrency = 4
const timeoutMs = 15_000
/** Waits before each new attempt. A busy host or a dropped connection is not a dead link. */
const retryDelaysMs = [
	2_000,
	8_000,
]

function markdownFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name)
		if (statSync(path).isDirectory()) {
			return markdownFiles(path)
		}
		return name.endsWith('.md')
			? [
					path,
				]
			: []
	})
}

// url -> files that cite it
const citations = new Map<string, Set<string>>()
for (const path of markdownFiles(contentDir)) {
	for (const match of readFileSync(path, 'utf8').matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)) {
		const url = match[1]
		citations.set(url, (citations.get(url) ?? new Set()).add(relative(root, path)))
	}
}

async function attempt(url: string): Promise<number> {
	async function request(method: 'HEAD' | 'GET'): Promise<number> {
		const response = await fetch(url, {
			headers: {
				'User-Agent': 'nextcontext-link-check',
			},
			method,
			redirect: 'follow',
			signal: AbortSignal.timeout(timeoutMs),
		})
		return response.status
	}
	try {
		const head = await request('HEAD')
		// Some hosts reject HEAD; confirm with GET before reporting.
		return head < 400 ? head : await request('GET')
	} catch {
		return 0
	}
}

async function status(url: string): Promise<number> {
	let code = await attempt(url)
	for (const delay of retryDelaysMs) {
		if (code !== 0 && code !== 429 && code < 500) {
			break
		}
		await new Promise((done) => setTimeout(done, delay))
		code = await attempt(url)
	}
	return code
}

const urls = [
	...citations.keys(),
].sort()
const broken: string[] = []
for (let index = 0; index < urls.length; index += concurrency) {
	const batch = urls.slice(index, index + concurrency)
	const results = await Promise.all(batch.map(status))
	batch.forEach((url, offset) => {
		const code = results[offset]
		if (code === 0 || code >= 400) {
			broken.push(
				`${code || 'no response'}  ${url}  (${[
					...(citations.get(url) ?? []),
				].join(', ')})`,
			)
		}
	})
}

if (broken.length > 0) {
	console.error(broken.join('\n'))
	console.error(`\nlinks: ${broken.length} of ${urls.length} broken`)
	process.exit(1)
}
console.info(`links: ${urls.length} ok`)
