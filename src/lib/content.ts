import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { type Pillar, absoluteUrl, pillars, site } from '@/lib/site'

export type Doc = {
	pillar: string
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
	return `# ${doc.title}\n\n> ${doc.description}\n\nCanonical: ${absoluteUrl(doc.path)}\nUpdated: ${doc.updated}\n\n${doc.body}\n`
}

function loadDocs(): Doc[] {
	const docs: Doc[] = []
	for (const pillar of pillars) {
		const dir = join(contentDir, pillar.slug)
		for (const file of readdirSync(dir).filter((name) => name.endsWith('.md'))) {
			const slug = file.slice(0, -3)
			const { body, data } = parseFrontmatter(readFileSync(join(dir, file), 'utf8'), file)
			const base = {
				body,
				description: data.description ?? '',
				markdownPath: `/${pillar.slug}/${slug}.md`,
				order: Number(data.order ?? 99),
				path: `/${pillar.slug}/${slug}`,
				pillar: pillar.slug,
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
	const pillarIndex = (slug: string): number => pillars.findIndex((pillar) => pillar.slug === slug)
	return docs.sort((a, b) => pillarIndex(a.pillar) - pillarIndex(b.pillar) || a.order - b.order)
}

// Read once per process: at build time every route is prerendered from this list.
const docs = loadDocs()

export function getDocs(): Doc[] {
	return docs
}

export function getPillar(slug: string): Pillar | undefined {
	return pillars.find((pillar) => pillar.slug === slug)
}

export function getPillarDocs(pillar: string): Doc[] {
	return docs.filter((doc) => doc.pillar === pillar)
}

export function getDoc(pillar: string, slug: string): Doc | undefined {
	return docs.find((doc) => doc.pillar === pillar && doc.slug === slug)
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
	const sections = pillars.map(
		(pillar) => `## ${pillar.title}\n\n${pillar.summary} Scoped pack: ${absoluteUrl(`/${pillar.slug}/llms.txt`)}\n\n${getPillarDocs(pillar.slug).map(docLine).join('\n')}`,
	)
	return `# ${site.name}\n\n> ${site.description}\n\nTarget: Next.js ${site.nextVersion} App Router with Cache Components. Rules are normative: one recommended way per decision, modern APIs only, no legacy or backward-compatible patterns. Each page cites its official source. ${docs.length} pages, ~${total} tokens in total (chars ÷ 4). Content updated ${site.contentUpdated}. ${site.disclaimer}\n\nEvery page is Markdown at its .md URL, or at its HTML URL with \`Accept: text/markdown\`.\n\n${sections.join('\n\n')}\n\n## Optional\n\n- [All pages in one file](${absoluteUrl('/llms-full.txt')}): ~${total} tokens\n- [Machine-readable catalog](${absoluteUrl('/index.json')}): JSON with URLs and token estimates\n`
}

export function llmsPillar(pillar: Pillar): string {
	const pillarDocs = getPillarDocs(pillar.slug)
	return `# ${site.name}: ${pillar.title}\n\n> ${pillar.summary}\n\nScoped context pack for Next.js ${site.nextVersion}. Full index: ${absoluteUrl('/llms.txt')}\n\n${pillarDocs.map((doc) => doc.markdown).join('\n---\n\n')}`
}

export function llmsFull(): string {
	return `# ${site.name}\n\n> ${site.description}\n\n${site.disclaimer} Content updated ${site.contentUpdated}.\n\n${docs.map((doc) => doc.markdown).join('\n---\n\n')}`
}
