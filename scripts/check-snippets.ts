// Type-checks every ts/tsx snippet in content/ against the installed next, react, valibot and date-fns,
// and lints it with Biome (biome/snippets.jsonc).
// Run: bun scripts/check-snippets.ts
//
// Each fence becomes a module in a scratch fixture under node_modules/.cache, so it never mixes with
// the app. A fence holding several files (each starting with a `// path/to/file.ts` comment) is split.
// Placeholder imports such as `@/lib/db` resolve to `any`; route helper types are declared loosely.
//
// A guide is complete code, so its files are written to their real paths and compiled as one project:
// `@/` resolves to the guide's own `src/`, and a missing file or export is an error. A guide with
// `builds-on: <slug>` in its frontmatter is compiled on top of that guide and may replace its files.
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const contentDir = join(root, 'content')
const guidesDir = join(contentDir, 'guides')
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

const fileComment = /^\/\/ [\w@.[\]()/-]+\.(ts|tsx)\b/

function extract(path: string): Snippet[] {
	const lines = readFileSync(path, 'utf8').split('\n')
	const snippets: Snippet[] = []
	let language: 'ts' | 'tsx' | null = null
	let start = 0
	let buffer: string[] = []
	function flush(): void {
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

// Test packages used by the testing page; they are not dependencies of this repository.
declare module '@playwright/test'
declare module 'bun:test'

// The Bun APIs that snippets use; the full types would add a dependency.
declare const Bun: {
	password: {
		hash(password: string, algorithm?: 'argon2id'): Promise<string>
		verify(password: string, hash: string): Promise<boolean>
	}
	randomUUIDv7(): string
	embeddedFiles: readonly Blob[]
	Archive: new (data: Uint8Array) => { extract(dir: string): Promise<number> }
}

// Loose stand-ins for the route helper types that \`next typegen\` generates per app.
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

const placeholders = `
// Placeholder modules used by snippets (data layer, auth, UI) resolve to \`any\`.
declare module '@/*'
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

/** Lints every checked project with Biome, in a copy because Biome skips `node_modules`. */
function lint(projects: Map<string, Map<string, Snippet>>): string[] {
	const dir = mkdtempSync(join(tmpdir(), 'nextcontext-lint-'))
	cpSync(join(root, 'biome', 'snippets.jsonc'), join(dir, 'biome.jsonc'))
	cpSync(join(root, 'biome', 'kebab-case-folders.grit'), join(dir, 'kebab-case-folders.grit'))
	for (const name of projects.keys()) {
		cpSync(join(fixture, name), join(dir, name), {
			recursive: true,
		})
	}
	const biome = spawnSync(
		join(root, 'node_modules', '.bin', 'biome'),
		[
			'lint',
			'--reporter=github',
			'--max-diagnostics=none',
			'.',
		],
		{
			cwd: dir,
			encoding: 'utf8',
		},
	)
	rmSync(dir, {
		recursive: true,
	})
	if (biome.status === 0) {
		return []
	}
	const found = biome.stdout.split('\n').flatMap((line) => {
		const hit = /^::error title=([^,]*),file=([^,]+),line=(\d+),.*?::(.*)$/.exec(line)
		const path = hit?.[2].split(`${basename(dir)}/`).at(-1) ?? ''
		const project = [
			...projects.keys(),
		].find((name) => path.startsWith(`${name}/`))
		const snippet = project && projects.get(project)?.get(path.slice(project.length + 1))
		return hit && snippet
			? [
					`${snippet.source}:${snippet.line + Number(hit[3]) - 1}  ${hit[4]} (${hit[1]})`,
				]
			: []
	})
	return found.length > 0
		? found
		: [
				`biome failed: ${biome.stdout}${biome.stderr}`,
			]
}

/** Runs tsc on one project and returns its errors with fixture positions mapped back to the Markdown. */
function typecheck(dir: string, config: object, globals: string, files: Map<string, Snippet>): string[] {
	mkdirSync(dir, {
		recursive: true,
	})
	writeFileSync(join(dir, 'tsconfig.json'), JSON.stringify(config, null, '\t'))
	writeFileSync(join(dir, 'globals.d.ts'), globals)
	for (const [name, { code }] of files) {
		mkdirSync(dirname(join(dir, name)), {
			recursive: true,
		})
		writeFileSync(join(dir, name), `${code}\n`)
	}
	const tsc = spawnSync(
		join(root, 'node_modules', '.bin', 'tsc'),
		[
			'-p',
			join(dir, 'tsconfig.json'),
			'--pretty',
			'false',
		],
		{
			cwd: dir,
			encoding: 'utf8',
		},
	)
	if (tsc.status === 0) {
		return []
	}
	return `${tsc.stdout}${tsc.stderr}`
		.trim()
		.split('\n')
		.map((line) => {
			const hit = /^(.+?)\((\d+),(\d+)\): (.*)$/.exec(line)
			const snippet = hit ? files.get(hit[1]) : undefined
			return hit && snippet ? `${snippet.source}:${snippet.line + Number(hit[2]) - 1}  ${hit[4]}` : line
		})
}

rmSync(fixture, {
	force: true,
	recursive: true,
})

const paths = markdownFiles(contentDir).sort()
const guides = paths.filter((path) => path.startsWith(guidesDir))
const snippets = paths.filter((path) => !path.startsWith(guidesDir)).flatMap(extract)
/** Each reference snippet gets a folder of its own, and keeps the path in its first comment. */
const reference = new Map(
	snippets.map((snippet, index) => {
		const path = fileComment.exec(snippet.code)?.[0].slice(3) ?? `snippet.${snippet.language}`
		return [
			`${String(index).padStart(3, '0')}/src/${path.replace(/^src\//, '')}`,
			snippet,
		]
	}),
)
const errors = typecheck(join(fixture, 'reference'), tsconfig, `${declarations}${placeholders}`, reference)
const checked = new Map([
	[
		'reference',
		reference,
	],
])

/** The files of one guide, by path. */
function guideProject(guide: string): Map<string, Snippet> {
	const project = new Map<string, Snippet>()
	for (const snippet of extract(guide)) {
		const path = fileComment.exec(snippet.code)?.[0].slice(3)
		if (!path || project.has(path)) {
			errors.push(`${snippet.source}:${snippet.line}  a guide snippet must start with a unique \`// path/to/file.ts\` comment`)
			continue
		}
		project.set(path, snippet)
	}
	return project
}

const guideProjects = new Map(
	guides.map((guide) => [
		guide,
		guideProject(guide),
	]),
)

/** The guide's files on top of those of the guides it builds on. */
function withBase(guide: string, seen: string[] = []): Map<string, Snippet> {
	const own = guideProjects.get(guide) ?? new Map<string, Snippet>()
	const base = /^builds-on: (.+)$/m.exec(readFileSync(guide, 'utf8'))?.[1].trim()
	if (!base) {
		return own
	}
	const basePath = join(guidesDir, `${base}.md`)
	if (!guideProjects.has(basePath) || seen.includes(basePath)) {
		errors.push(`${relative(root, guide)}:1  \`builds-on: ${base}\` is not another guide`)
		return own
	}
	return new Map([
		...withBase(basePath, [
			...seen,
			guide,
		]),
		...own,
	])
}

let guideFiles = 0
for (const guide of guides) {
	const project = withBase(guide)
	const name = relative(contentDir, guide).replace(/\.md$/, '')
	checked.set(name, guideProjects.get(guide) ?? new Map())
	guideFiles += guideProjects.get(guide)?.size ?? 0
	errors.push(
		...typecheck(
			join(fixture, name),
			{
				...tsconfig,
				compilerOptions: {
					...tsconfig.compilerOptions,
					noImplicitAny: true,
					paths: {
						'@/*': [
							'./src/*',
						],
					},
				},
			},
			declarations,
			project,
		),
	)
}

errors.push(...lint(checked))
if (errors.length > 0) {
	console.error(errors.join('\n'))
	console.error(`\nsnippets: errors in ${snippets.length} reference snippet(s) and ${guides.length} guide(s)`)
	process.exit(1)
}
console.info(`snippets: ${snippets.length} ok, ${guides.length} guide(s) with ${guideFiles} files ok`)
