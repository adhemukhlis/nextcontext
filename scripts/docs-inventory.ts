// Diffs the official Next.js docs index against docs/syllabus-inventory.tsv.
// Run on each Next.js release: bun scripts/docs-inventory.ts
// Lists pages added to or removed from the official App Router docs, so the syllabus and the
// affected nextcontext pages can be updated. Exits 1 when the inventory is out of date.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const inventoryPath = join(root, 'docs', 'syllabus-inventory.tsv')
const indexUrl = 'https://nextjs.org/docs/llms.txt'

const response = await fetch(indexUrl, {
	headers: {
		'User-Agent': 'nextcontext-docs-inventory',
	},
})
if (!response.ok) {
	console.error(`docs-inventory: ${indexUrl} returned ${response.status}`)
	process.exit(2)
}
const index = await response.text()
const version = /@doc-version: (\S+)/.exec(index)?.[1] ?? 'unknown'

// Section index pages (Getting Started, Guides, ...) are links too; keep every docs URL except the Pages Router.
const official = new Map<string, string>()
for (const match of index.matchAll(/\[([^\]]+)\]\((https:\/\/nextjs\.org\/docs[^)\s]*)\)/g)) {
	const [, title, url] = match
	if (!url.startsWith('https://nextjs.org/docs/pages') && !url.endsWith('.txt')) {
		official.set(url.replace(/\/$/, ''), title)
	}
}

const tracked = new Map<string, string>()
for (const line of readFileSync(inventoryPath, 'utf8').trim().split('\n').slice(1)) {
	const [url, , title, module, decision] = line.split('\t')
	tracked.set(url.replace(/\/$/, ''), `${title} [${module}/${decision}]`)
}

const added = [
	...official,
].filter(([url]) => !tracked.has(url))
// The index lists pages, not every section root; only report removals of pages it would list.
const removed = [
	...tracked,
].filter(([url]) => !official.has(url) && url.split('/').length > 5)

console.info(`Official docs: Next.js ${version}, ${official.size} App Router pages in the index`)
console.info(`Inventory:     ${tracked.size} rows in docs/syllabus-inventory.tsv\n`)
if (added.length > 0) {
	console.info(`New in the official docs (${added.length}): classify each in the inventory`)
	for (const [url, title] of added) {
		console.info(`  + ${title}  ${url}`)
	}
}
if (removed.length > 0) {
	console.info(`\nNo longer in the official index (${removed.length}): check the nextcontext pages that cite them`)
	for (const [url, title] of removed) {
		console.info(`  - ${title}  ${url}`)
	}
}
if (added.length === 0 && removed.length === 0) {
	console.info('docs-inventory: up to date')
} else {
	process.exit(1)
}
