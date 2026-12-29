// Content and constraint lint for content/<group>/<slug>.md. Run: bun scripts/check-content.ts
// Enforces the format and budget rules in AGENTS.md and the Constraints in README.md.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { isSetupPath } from '../src/lib/setup-files'
import { tasks } from '../src/lib/tasks'

const root = fileURLToPath(new URL('..', import.meta.url))
const contentDir = join(root, 'content')

/** Whole-file budgets at characters ÷ 4: about 600 tokens for a reference page, 1,750 for a guide. */
const maxChars = {
	guide: 7000,
	reference: 2300,
}
/** Reference pages allowed over the budget for now. Trim them, then remove them from this list. */
const overBudget = new Set([
	join('content', 'discoverable', 'sitemap-robots-og.md'),
	join('content', 'foundations', 'code-style.md'),
	join('content', 'foundations', 'project-setup.md'),
	join('content', 'foundations', 'project-structure.md'),
])
const maxDescription = 140
const requiredKeys = [
	'title',
	'description',
	'order',
	'updated',
] as const
/**
 * Section order. `Do / Don't` and `Decision` are alternatives for the second slot.
 * A page may open with `Outline`, the whole map of its topic, or `Install & Setup`, its steps in order.
 * It can then leave out the sections in `openerCovers`.
 */
const sectionOrder = [
	[
		'Rules',
	],
	[
		"Do / Don't",
		'Decision',
	],
	[
		'Snippet',
	],
	[
		'Gotchas',
	],
	[
		'Sources',
	],
] as const
const openers: readonly string[] = [
	'Outline',
	'Install & Setup',
]
const openerCovers = new Set([
	"Do / Don't",
	'Decision',
	'Snippet',
])
const guideSectionOrder = [
	[
		'Applies',
	],
	[
		'Steps',
	],
	[
		'Check',
	],
	[
		'Before production',
	],
	[
		'Sources',
	],
] as const
const fenceLanguages = new Set([
	'ts',
	'tsx',
	'bash',
	'json',
	'css',
	'dockerfile',
	'txt',
	'md',
	'yaml',
	'toml',
])

/** Packages a snippet may import (README Constraints). Local `@/` and `./` imports are placeholders. */
function allowedImport(source: string): boolean {
	return (
		source === 'next' ||
		source.startsWith('next/') ||
		source === 'react' ||
		source === 'react-dom' ||
		source.startsWith('react/') ||
		source.startsWith('react-dom/') ||
		source.startsWith('node:') ||
		source.startsWith('@/') ||
		source.startsWith('.') ||
		[
			'valibot',
			'date-fns',
			'@playwright/test',
			'bun:test',
			'server-only',
			'client-only',
		].includes(source) ||
		source.startsWith('date-fns/')
	)
}

/** Legacy or experimental APIs. Never allowed in snippets, `## Rules` or `## Decision`. */
const banned: [
	RegExp,
	string,
][] = [
	[
		/export const (dynamic|revalidate|fetchCache|runtime|dynamicParams|preferredRegion)\b/,
		'legacy route segment config',
	],
	[
		/\b(getServerSideProps|getStaticProps|getStaticPaths|getInitialProps)\b/,
		'Pages Router data API',
	],
	[
		/\bunstable_(cache|noStore)\b/,
		'previous caching model',
	],
	[
		/next\/(router|head|legacy\/image|amp)\b/,
		'Pages Router or legacy module',
	],
	[
		/\bmiddleware\.(ts|js)\b/,
		'middleware.ts (use proxy.ts)',
	],
	[
		/\bexperimental\b|\bunstable_\w+/,
		'experimental API (stable APIs only)',
	],
	[
		/\b(forbidden|unauthorized)\(\)/,
		'needs the experimental authInterrupts flag',
	],
	[
		/\bwebpack\b|\.babelrc|babel\.config/,
		'webpack or Babel (Turbopack only)',
	],
]

/** Words that docs/glossary.md replaces with one term. */
const avoidedWords = readFileSync(join(root, 'docs', 'glossary.md'), 'utf8')
	.split('\n')
	.filter((line) => line.startsWith('| '))
	.slice(2)
	.flatMap((line) => {
		const [, term, , avoid] = line.split('|').map((cell) => cell.trim())
		return avoid
			.split(',')
			.map((word) => word.trim())
			.filter((word) => word !== '-')
			.map((word) => ({
				pattern: new RegExp(`\\b${word}\\b`, 'i'),
				term,
				word,
			}))
	})

type Problem = {
	file: string
	line: number
	message: string
}

const problems: Problem[] = []

function report(file: string, line: number, message: string): void {
	problems.push({
		file,
		line,
		message,
	})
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

function checkFile(path: string): void {
	const file = relative(root, path)
	const raw = readFileSync(path, 'utf8')
	const lines = raw.split('\n')
	const kind = file.startsWith(join('content', 'guides')) ? 'guide' : 'reference'

	if (raw.length > maxChars[kind] && !overBudget.has(file)) {
		report(file, 1, `file is ${raw.length} characters; the budget is ${maxChars[kind]}`)
	}

	// Frontmatter
	const match = /^---\n([\s\S]*?)\n---\n/.exec(raw)
	if (!match) {
		report(file, 1, 'missing frontmatter')
		return
	}
	const data = Object.fromEntries(
		match[1]
			.split('\n')
			.filter((line) => line.includes(':'))
			.map((line) => [
				line.slice(0, line.indexOf(':')).trim(),
				line.slice(line.indexOf(':') + 1).trim(),
			]),
	)
	for (const key of requiredKeys) {
		if (!data[key]) {
			report(file, 1, `frontmatter is missing \`${key}\``)
		}
	}
	if (data.description && data.description.length > maxDescription) {
		report(file, 1, `description is ${data.description.length} characters; the limit is ${maxDescription}`)
	}
	if (data.order && !/^\d+$/.test(data.order)) {
		report(file, 1, '`order` must be a whole number')
	}
	if (data.updated && !/^\d{4}-\d{2}-\d{2}$/.test(data.updated)) {
		report(file, 1, '`updated` must be YYYY-MM-DD')
	}

	// Walk the body: sections, fences and the Markdown subset
	const bodyStart = match[0].split('\n').length - 1
	const sections: string[] = []
	let section = ''
	let inFence = false
	let fence: string[] = []
	let fenceStart = 0
	let leadSeen = false
	const sourcesLinks: string[] = []
	const appliesLinks: string[] = []

	for (let index = bodyStart; index < lines.length; index++) {
		const line = lines[index]
		const lineNo = index + 1

		if (line.startsWith('```')) {
			if (inFence) {
				checkSnippet(file, fenceStart, fence.join('\n'))
				inFence = false
				fence = []
			} else {
				inFence = true
				fenceStart = lineNo
				const language = line.slice(3).trim()
				if (!language) {
					report(file, lineNo, 'code fence needs a language')
				} else if (!fenceLanguages.has(language)) {
					report(file, lineNo, `unexpected fence language \`${language}\``)
				}
			}
			continue
		}
		if (inFence) {
			fence.push(line)
			continue
		}

		const heading = /^(#+) (.*)$/.exec(line)
		if (heading) {
			if (heading[1].length === 1 || heading[1].length > 3) {
				report(file, lineNo, 'only ## and ### headings are supported')
			}
			if (heading[1].length === 2) {
				section = heading[2].trim()
				sections.push(section)
			}
			continue
		}
		if (!section && line.trim()) {
			leadSeen = true
		}

		const prose = line.replace(/`[^`]*`/g, '``')
		if (/<\/?[a-zA-Z]/.test(prose)) {
			report(file, lineNo, 'HTML is not supported; wrap tags in inline code')
		}
		if (section !== 'Sources') {
			for (const { pattern, term, word } of avoidedWords) {
				if (pattern.test(prose)) {
					report(file, lineNo, `"${word}" is "${term}" in docs/glossary.md`)
				}
			}
		}
		if (/!\[/.test(prose)) {
			report(file, lineNo, 'images are not supported')
		}
		if (/^>/.test(line) && !/^> (?!```)[^\s>#|]/.test(line)) {
			report(file, lineNo, 'a note is `> ` and text or a list item, without tables, headings, code fences or nesting')
		}
		if (/^\s+([-*+]|\d+\.) /.test(line)) {
			report(file, lineNo, 'nested lists are not supported')
		}
		for (const [, link] of prose.matchAll(/\]\((\/[^)]*)\)/g)) {
			if (!isSetupPath(link) && !existsSync(join(contentDir, `${link}.md`))) {
				report(file, lineNo, `\`${link}\` is not a page; link pages as /<module>/<slug>`)
			}
			if (section === 'Applies') {
				appliesLinks.push(link)
			}
		}
		if (openers.includes(section) || section === 'Rules' || section === 'Decision' || section === 'Steps') {
			for (const [pattern, why] of banned) {
				if (pattern.test(line)) {
					report(file, lineNo, `${why} in ## ${section}`)
				}
			}
		}
		if (section === 'Sources') {
			for (const link of line.matchAll(/\]\((https?:[^)]+)\)/g)) {
				sourcesLinks.push(link[1])
			}
		}
	}
	if (inFence) {
		report(file, fenceStart, 'code fence is not closed')
	}

	if (!leadSeen) {
		report(file, bodyStart + 1, 'a lead paragraph must come before the first section')
	}
	const order = expectedOrder(kind, sections)
	const expected = order.map((slot) => slot.join(' or ')).join(', ')
	const matches = sections.length === order.length && sections.every((name, index) => order[index].includes(name))
	if (!matches) {
		report(file, bodyStart + 1, `sections are [${sections.join(', ')}]; expected ${expected}`)
	}
	if (kind === 'guide' && appliesLinks.length === 0) {
		report(file, lines.length, '## Applies needs links to the reference pages the guide uses')
	}
	if (!sourcesLinks.some((link) => link.startsWith('https://nextjs.org/docs/'))) {
		report(file, lines.length, '## Sources needs at least one https://nextjs.org/docs/ link')
	}
}

function expectedOrder(kind: string, sections: readonly string[]): readonly (readonly string[])[] {
	if (kind === 'guide') {
		return guideSectionOrder
	}
	if (!openers.includes(sections[0])) {
		return sectionOrder
	}
	const rest = sectionOrder.filter((slot) => slot.some((name) => !openerCovers.has(name) || sections.includes(name)))
	return [
		openers,
		...rest,
	]
}

function checkSnippet(file: string, start: number, code: string): void {
	code.split('\n').forEach((line, offset) => {
		const lineNo = start + 1 + offset
		const source = /(?:^|\s)(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]/.exec(line)?.[1] ?? /^\s*import\s+['"]([^'"]+)['"]/.exec(line)?.[1]
		if (source && !allowedImport(source)) {
			report(file, lineNo, `snippet imports \`${source}\`; only next, react, Web Platform APIs, valibot, date-fns, @playwright/test and bun:test are allowed`)
		}
		for (const [pattern, why] of banned) {
			if (pattern.test(line)) {
				report(file, lineNo, `${why} in a snippet`)
			}
		}
	})
}

for (const path of markdownFiles(contentDir).sort()) {
	checkFile(path)
}

// The task index must reach every page, and only pages that exist.
const tasksFile = join('src', 'lib', 'tasks.ts')
const taskPages = new Set(tasks.flatMap(({ pages }) => pages))
const contentPages = new Set(markdownFiles(contentDir).map((path) => relative(contentDir, path).slice(0, -3)))
for (const page of taskPages) {
	if (!contentPages.has(page)) {
		report(tasksFile, 1, `\`${page}\` is not a page`)
	}
}
for (const page of contentPages) {
	if (!taskPages.has(page)) {
		report(tasksFile, 1, `\`${page}\` is in no task; add it to one`)
	}
}
for (const { pages, task } of tasks) {
	if (pages.length > 4) {
		report(tasksFile, 1, `"${task}" lists ${pages.length} pages; the limit is 4`)
	}
}

if (problems.length > 0) {
	for (const { file, line, message } of problems) {
		console.error(`${file}:${line}  ${message}`)
	}
	console.error(`\n${problems.length} problem(s)`)
	process.exit(1)
}
console.info('content: ok')
