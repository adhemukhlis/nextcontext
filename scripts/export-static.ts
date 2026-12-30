/**
 * Static snapshot for hosts without a Node/Bun server.
 *
 * `output: 'export'` cannot be used: it requires `dynamic = 'force-static'` on Route Handlers,
 * which Cache Components rejects. Instead this script starts the production build once,
 * fetches every route and writes the responses to out/. Rewrites, headers and real 404
 * status codes need a server, so the snapshot does not have them (see README).
 *
 * Usage: SITE_URL=https://demo.example.com bun run export
 */
import { type ChildProcess, spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { setupFiles } from '../src/lib/setup-files'

type Catalog = {
	modules: {
		slug: string
		pages: {
			slug: string
		}[]
	}[]
}

const port = Number(process.env.EXPORT_PORT ?? 3999)
const origin = `http://127.0.0.1:${port}`
const concurrency = 8
const outDir = join(process.cwd(), 'out')

async function waitForServer(server: ChildProcess): Promise<void> {
	for (let attempt = 0; attempt < 60; attempt++) {
		if (server.exitCode !== null) {
			throw new Error('Server exited early; run `bun run build` first.')
		}
		try {
			if ((await fetch(`${origin}/llms.txt`)).ok) {
				return
			}
		} catch {
			// not listening yet
		}
		await new Promise((resolve) => setTimeout(resolve, 500))
	}
	throw new Error('Server did not start within 30s')
}

async function save(path: string, file: string, expectedStatus = 200): Promise<void> {
	const response = await fetch(`${origin}${path}`)
	if (response.status !== expectedStatus) {
		throw new Error(`${path} returned ${response.status}, expected ${expectedStatus}`)
	}
	const target = join(outDir, file)
	mkdirSync(dirname(target), {
		recursive: true,
	})
	writeFileSync(target, Buffer.from(await response.arrayBuffer()))
}

async function main(): Promise<void> {
	if (!existsSync('.next/BUILD_ID')) {
		throw new Error('No production build found; run `bun run build` first.')
	}
	rmSync(outDir, {
		force: true,
		recursive: true,
	})
	const server = spawn(
		'next',
		[
			'start',
			'-p',
			String(port),
		],
		{
			env: process.env,
			stdio: 'ignore',
		},
	)
	try {
		await waitForServer(server)
		const catalog = (await (await fetch(`${origin}/index.json`)).json()) as Catalog
		const files: [
			string,
			string,
		][] = [
			[
				'/',
				'index.html',
			],
			[
				'/evals',
				'evals.html',
			],
			[
				'/llms.txt',
				'llms.txt',
			],
			[
				'/llms-full.txt',
				'llms-full.txt',
			],
			[
				'/index.json',
				'index.json',
			],
			[
				'/.well-known/agent-skills/index.json',
				'.well-known/agent-skills/index.json',
			],
			[
				'/.well-known/agent-skills/nextcontext.tar.gz',
				'.well-known/agent-skills/nextcontext.tar.gz',
			],
			[
				'/sitemap.xml',
				'sitemap.xml',
			],
			[
				'/robots.txt',
				'robots.txt',
			],
			[
				'/manifest.webmanifest',
				'manifest.webmanifest',
			],
			[
				'/icon.svg',
				'icon.svg',
			],
			[
				'/opengraph-image',
				'opengraph-image',
			],
		]
		for (const module of catalog.modules) {
			files.push(
				[
					`/${module.slug}`,
					`${module.slug}.html`,
				],
				[
					`/${module.slug}/llms.txt`,
					`${module.slug}/llms.txt`,
				],
			)
			for (const page of module.pages) {
				const path = `/${module.slug}/${page.slug}`
				files.push(
					[
						path,
						`${path.slice(1)}.html`,
					],
					[
						`${path}.md`,
						`${path.slice(1)}.md`,
					],
				)
			}
		}
		for (const file of Object.keys(setupFiles)) {
			files.push([
				`/assets/${file}`,
				`assets/${file}`,
			])
		}
		// All at once is too many connections: the server resets some of them.
		for (let index = 0; index < files.length; index += concurrency) {
			await Promise.all(files.slice(index, index + concurrency).map(([path, file]) => save(path, file)))
		}
		await save('/__export-404__', '404.html', 404)
		cpSync('.next/static', join(outDir, '_next/static'), {
			recursive: true,
		})
		cpSync('public', outDir, {
			filter: (source) => !source.endsWith('.gitkeep'),
			recursive: true,
		})
		console.info(`Exported ${files.length + 1} routes to out/`)
	} finally {
		server.kill()
	}
}

main().catch((error: unknown) => {
	console.error(error)
	process.exit(1)
})
