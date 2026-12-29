import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { isSetupPath } from '@/lib/setup-files'
import { type Module, absoluteUrl, guidesSlug, modules, site } from '@/lib/site'
import { tasks } from '@/lib/tasks'

export type Doc = {
	module: string
	slug: string
	title: string
	description: string
	order: number
	body: string
	/** Slug of the guide this one extends, from frontmatter `builds-on`. */
	buildsOn?: string
	path: string
	markdownPath: string
	markdown: string
	tokens: number
	/** Short hash of the source file. It changes with any edit, so a saved copy can be compared. */
	rev: string
	/** Last content change, YYYY-MM-DD, from frontmatter `updated`. */
	updated: string
}

const contentDir = join(process.cwd(), 'content')

/** Rough token estimate used for budgeting: characters ÷ 4. */
export function estimateTokens(text: string): number {
	return Math.ceil(text.length / 4)
}

function parseFrontmatter(
	raw: string,
	file: string,
): {
	data: Record<string, string>
	body: string
} {
	const match = /^---\n([\s\S]*?)\n---\n?/.exec(raw)
	if (!match) {
		throw new Error(`Missing frontmatter in ${file}`)
	}
	const data: Record<string, string> = {}
	for (const line of match[1].split('\n')) {
		const index = line.indexOf(':')
		if (index > 0) {
			data[line.slice(0, index).trim()] = line.slice(index + 1).trim()
		}
	}
	return {
		body: raw.slice(match[0].length).trim(),
		data,
	}
}

function toMarkdown(doc: Omit<Doc, 'markdown' | 'tokens'>, link: (path: string) => string, pointer = ''): string {
	const body = doc.body.replace(/\]\((\/[^)]+)\)/g, (_, path: string) => `](${link(path)}${isSetupPath(path) ? '' : '.md'})`)
	return `# ${doc.title}\n\n> ${doc.description}\n\n${pointer}Canonical: ${absoluteUrl(doc.path)}\nUpdated: ${doc.updated} (rev ${doc.rev})\n\n${body}\n`
}

/** The page inside a pack, which already links the index or is the index. */
function packMarkdown(doc: Doc): string {
	return toMarkdown(doc, absoluteUrl)
}

/** The page for a local copy, where links point to files two levels below the root of the copy. */
export function relativeMarkdown(doc: Doc): string {
	return toMarkdown(doc, (path) => `..${path}`)
}

function loadDocs(): Doc[] {
	const docs: Doc[] = []
	for (const module of modules) {
		const dir = join(contentDir, module.slug)
		for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
			const slug = file.slice(0, -3)
			const raw = readFileSync(join(dir, file), 'utf8')
			const { body, data } = parseFrontmatter(raw, file)
			const base = {
				body,
				buildsOn: data['builds-on'],
				description: data.description ?? '',
				markdownPath: `/${module.slug}/${slug}.md`,
				module: module.slug,
				order: Number(data.order ?? 99),
				path: `/${module.slug}/${slug}`,
				rev: createHash('sha256').update(raw).digest('hex').slice(0, 8),
				slug,
				title: data.title ?? slug,
				updated: data.updated ?? site.contentUpdated,
			}
			// Site links become absolute Markdown URLs, so an agent can follow them from any copy of the page.
			// The pointer leads an agent that landed on this page to all the others.
			const markdown = toMarkdown(base, absoluteUrl, `Index of all pages: ${absoluteUrl('/llms.txt')}\n`)
			docs.push({
				...base,
				markdown,
				tokens: estimateTokens(markdown),
			})
		}
	}
	function moduleIndex(slug: string): number {
		return modules.findIndex((module) => module.slug === slug)
	}
	return docs.sort((a, b) => moduleIndex(a.module) - moduleIndex(b.module) || a.order - b.order)
}

// Read once per process: at build time every route is prerendered from this list.
const docs = loadDocs()

export function getDocs(): Doc[] {
	return docs
}

/** Page counts for the home page and llms.txt, such as "49 reference pages and 2 guides". */
export function pageCounts(): string {
	const guides = getModuleDocs(guidesSlug).length
	return `${docs.length - guides} reference pages and ${guides} guides`
}

export function getModule(slug: string): Module | undefined {
	return modules.find((module) => module.slug === slug)
}

export function getModuleDocs(module: string): Doc[] {
	return docs.filter((doc) => doc.module === module)
}

export function getDoc(module: string, slug: string): Doc | undefined {
	return docs.find((doc) => doc.module === module && doc.slug === slug)
}

export function getSiblings(doc: Doc): {
	previous?: Doc
	next?: Doc
} {
	const index = docs.indexOf(doc)
	return {
		next: docs[index + 1],
		previous: docs[index - 1],
	}
}

function docLine(doc: Doc): string {
	const base = doc.buildsOn ? `. Extends ${guidesSlug}/${doc.buildsOn}` : ''
	return `- [${doc.title}](${absoluteUrl(doc.markdownPath)}): ${doc.description}${base} (~${doc.tokens} tokens, rev ${doc.rev})`
}

/** One line per task with the pages to read, for llms.txt and the skill. */
export function taskLines(format: (path: string) => string): string {
	return tasks.map(({ pages, task }) => `- ${task}: ${pages.map(format).join(', ')}`).join('\n')
}

export function llmsIndex(): string {
	const total = docs.reduce((sum, doc) => sum + doc.tokens, 0)
	const sections = modules.map(
		(module) => `## ${module.title}\n\n${module.summary} Scoped pack: ${absoluteUrl(`/${module.slug}/llms.txt`)}\n\n${getModuleDocs(module.slug).map(docLine).join('\n')}`,
	)
	return `# ${site.name}\n\n> ${site.description}\n\nTarget: Next.js ${site.nextVersion} App Router with Cache Components. Rules are normative: one recommended way per decision, modern APIs only, no legacy or backward-compatible patterns. Each page cites its official source. Guides build one feature with complete code and link the reference pages they apply. ${pageCounts()}, ~${total} tokens in total (chars ÷ 4). Content updated ${site.contentUpdated}. ${site.disclaimer}\n\nEvery page is Markdown at its .md URL, or at its HTML URL with \`Accept: text/markdown\`. A page's \`rev\` changes with its content. Search: ${absoluteUrl('/.well-known/search?q={query}')} returns the best matching pages as Markdown. MCP server: ${absoluteUrl('/mcp')} (Streamable HTTP, no sign-in).\n\n## By task\n\nFind your task, then fetch only these pages, plus the guide that a guide extends; their URLs and descriptions are in the sections below.\n\n${taskLines((path) => path)}\n\n${sections.join('\n\n')}\n\n## Optional\n\n- [All pages in one file](${absoluteUrl('/llms-full.txt')}): ~${total} tokens\n- [Machine-readable catalog](${absoluteUrl('/index.json')}): JSON with URLs, tasks, revisions and token estimates\n- [Agent skill](${absoluteUrl('/.well-known/agent-skills/index.json')}): all pages as an installable skill\n`
}

export function llmsModule(module: Module): string {
	const moduleDocs = getModuleDocs(module.slug)
	return `# ${site.name}: ${module.title}\n\n> ${module.summary}\n\nScoped context pack for Next.js ${site.nextVersion}. Full index: ${absoluteUrl('/llms.txt')}\n\n${moduleDocs.map(packMarkdown).join('\n---\n\n')}`
}

export function llmsFull(): string {
	return `# ${site.name}\n\n> ${site.description}\n\n${site.disclaimer} Content updated ${site.contentUpdated}.\n\n${docs.map(packMarkdown).join('\n---\n\n')}`
}
