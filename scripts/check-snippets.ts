// Type-checks every ts/tsx snippet in content/ against the installed next, react, valibot and date-fns.
// Run: bun scripts/check-snippets.ts
//
// Each fence becomes a module in a scratch fixture under node_modules/.cache, so it never mixes with
// the app. A fence holding several files (each starting with a `// path/to/file.ts` comment) is split.
// Placeholder imports such as `@/lib/db` resolve to `any`; route helper types are declared loosely.
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const contentDir = join(root, 'content')
const fixture = join(root, 'node_modules', '.cache', 'nextcontext-snippets')

type Snippet = {
	source: string
	line: number
	language: 'ts' | 'tsx'
	code: string
}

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

const fileComment = /^\/\/ [\w@.[\]()-]+\/[\w@.[\]()/-]*\.(ts|tsx)\b/

function extract(path: string): Snippet[] {
	const lines = readFileSync(path, 'utf8').split('\n')
	const snippets: Snippet[] = []
	let language: 'ts' | 'tsx' | null = null
	let start = 0
	let buffer: string[] = []
	const flush = (): void => {
		if (language && buffer.some((line) => line.trim())) {
			snippets.push({
				code: buffer.join('\n'),
				language,
				line: start,
				source: relative(root, path),
			})
		}
		buffer = []
	}
	lines.forEach((line, index) => {
		if (language === null) {
			const open = /^```(ts|tsx)\s*$/.exec(line)
			if (open) {
				language = open[1] as 'ts' | 'tsx'
				start = index + 2
			}
			return
		}
		if (line.startsWith('```')) {
			flush()
			language = null
			return
		}
		if (fileComment.test(line) && buffer.some((previous) => previous.trim())) {
			flush()
			start = index + 1
		}
		buffer.push(line)
	})
	return snippets
}

const declarations = `/// <reference types="next" />
/// <reference types="next/image-types/global" />

// Placeholder modules used by snippets (data layer, auth, UI) resolve to \`any\`.
declare module '@/*'

// Test packages used by the testing page; they are not dependencies of this repository.
declare module '@playwright/test'
declare module 'bun:test'

// Loose stand-ins for the route helper types that \`next typegen\` generates per app.
// biome-ignore lint/suspicious/noExplicitAny: generated types are exact per route; any avoids false positives here
type RouteParams = Record<string, any>
type PageProps<_Route extends string> = {
	params: Promise<RouteParams>
	searchParams: Promise<Record<string, string | string[] | undefined>>
}
type LayoutProps<_Route extends string> = {
	children: import('react').ReactNode
	params: Promise<RouteParams>
	[slot: string]: unknown
}
type RouteContext<_Route extends string> = {
	params: Promise<RouteParams>
}
`

const tsconfig = {
	compilerOptions: {
		jsx: 'react-jsx',
		lib: [
			'dom',
			'dom.iterable',
			'esnext',
		],
		module: 'esnext',
		moduleDetection: 'force',
		moduleResolution: 'bundler',
		noEmit: true,
		// Placeholder imports are `any`; callbacks over them would otherwise all report implicit any.
		noImplicitAny: false,
		skipLibCheck: true,
		strict: true,
		target: 'ES2022',
		types: [
			'node',
			'react',
			'react-dom',
		],
		typeRoots: [
			join(root, 'node_modules', '@types'),
		],
	},
	include: [
		'**/*.ts',
		'**/*.tsx',
	],
}

const snippets = markdownFiles(contentDir).sort().flatMap(extract)
rmSync(fixture, {
	force: true,
	recursive: true,
})
mkdirSync(fixture, {
	recursive: true,
})
writeFileSync(join(fixture, 'tsconfig.json'), JSON.stringify(tsconfig, null, '\t'))
writeFileSync(join(fixture, 'globals.d.ts'), declarations)

const origin = new Map<string, Snippet>()
snippets.forEach((snippet, index) => {
	const name = `${String(index).padStart(3, '0')}.${snippet.language}`
	origin.set(name, snippet)
	writeFileSync(join(fixture, name), `${snippet.code}\n`)
})

const tsc = spawnSync(
	join(root, 'node_modules', '.bin', 'tsc'),
	[
		'-p',
		join(fixture, 'tsconfig.json'),
		'--pretty',
		'false',
	],
	{
		cwd: fixture,
		encoding: 'utf8',
	},
)
const output = `${tsc.stdout}${tsc.stderr}`.trim()

if (tsc.status !== 0) {
	// Map fixture positions back to the Markdown file and line.
	const mapped = output.split('\n').map((line) => {
		const hit = /^(\d{3}\.tsx?)\((\d+),(\d+)\): (.*)$/.exec(line)
		const snippet = hit ? origin.get(hit[1]) : undefined
		return hit && snippet ? `${snippet.source}:${snippet.line + Number(hit[2]) - 1}  ${hit[4]}` : line
	})
	console.error(mapped.join('\n'))
	console.error(`\nsnippets: type errors in ${snippets.length} snippet(s) checked`)
	process.exit(1)
}
console.info(`snippets: ${snippets.length} ok`)
