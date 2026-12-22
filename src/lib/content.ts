import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { type Module, absoluteUrl, guidesSlug, modules, site } from '@/lib/site'

export type Doc = {
	module: string
	slug: string
	title: string
	description: string
	order: number
	body: string
	path: string
	markdownPath: string
	markdown: string
	tokens: number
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

function toMarkdown(doc: Omit<Doc, 'markdown' | 'tokens'>): string {
	// Site links become absolute Markdown URLs, so an agent can follow them from any copy of the page.
	const body = doc.body.replace(/\]\((\/[^)]+)\)/g, (_, path: string) => `](${absoluteUrl(path)}.md)`)
	return `# ${doc.title}\n\n> ${doc.description}\n\nCanonical: ${absoluteUrl(doc.path)}\nUpdated: ${doc.updated}\n\n${body}\n`
}

function loadDocs(): Doc[] {
	const docs: Doc[] = []
	for (const module of modules) {
		const dir = join(contentDir, module.slug)
		for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
			const slug = file.slice(0, -3)
			const { body, data } = parseFrontmatter(readFileSync(join(dir, file), 'utf8'), file)
			const base = {
				body,
				description: data.description ?? '',
				markdownPath: `/${module.slug}/${slug}.md`,
				module: module.slug,
				order: Number(data.order ?? 99),
				path: `/${module.slug}/${slug}`,
				slug,
				title: data.title ?? slug,
				updated: data.updated ?? site.contentUpdated,
			}
			const markdown = toMarkdown(base)
			docs.push({
				...base,
				markdown,
				tokens: estimateTokens(markdown),
			})
		}
	}
	const moduleIndex = (slug: string): number => modules.findIndex((module) => module.slug === slug)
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
	return `- [${doc.title}](${absoluteUrl(doc.markdownPath)}): ${doc.description} (~${doc.tokens} tokens)`
}

export function llmsIndex(): string {
	const total = docs.reduce((sum, doc) => sum + doc.tokens, 0)
	const sections = modules.map(
		(module) => `## ${module.title}\n\n${module.summary} Scoped pack: ${absoluteUrl(`/${module.slug}/llms.txt`)}\n\n${getModuleDocs(module.slug).map(docLine).join('\n')}`,
	)
	return `# ${site.name}\n\n> ${site.description}\n\nTarget: Next.js ${site.nextVersion} App Router with Cache Components. Rules are normative: one recommended way per decision, modern APIs only, no legacy or backward-compatible patterns. Each page cites its official source. Guides build one feature with complete code and link the reference pages they apply. ${pageCounts()}, ~${total} tokens in total (chars ÷ 4). Content updated ${site.contentUpdated}. ${site.disclaimer}\n\nEvery page is Markdown at its .md URL, or at its HTML URL with \`Accept: text/markdown\`.\n\n${sections.join('\n\n')}\n\n## Optional\n\n- [All pages in one file](${absoluteUrl('/llms-full.txt')}): ~${total} tokens\n- [Machine-readable catalog](${absoluteUrl('/index.json')}): JSON with URLs and token estimates\n`
}

export function llmsModule(module: Module): string {
	const moduleDocs = getModuleDocs(module.slug)
	return `# ${site.name}: ${module.title}\n\n> ${module.summary}\n\nScoped context pack for Next.js ${site.nextVersion}. Full index: ${absoluteUrl('/llms.txt')}\n\n${moduleDocs.map((doc) => doc.markdown).join('\n---\n\n')}`
}

export function llmsFull(): string {
	return `# ${site.name}\n\n> ${site.description}\n\n${site.disclaimer} Content updated ${site.contentUpdated}.\n\n${docs.map((doc) => doc.markdown).join('\n---\n\n')}`
}
