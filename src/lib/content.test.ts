import { expect, test } from 'bun:test'
import { createHash } from 'node:crypto'

import { getDocs, getSiblings, llmsFull, llmsIndex, relativeMarkdown } from '@/lib/content'
import { setupFiles } from '@/lib/setup-files'
import { absoluteUrl } from '@/lib/site'
import { skillArchive, skillIndex } from '@/lib/skill'

const docs = getDocs()

test('served Markdown links other pages by their absolute .md URL', () => {
	for (const { markdown, path } of docs) {
		expect(markdown.replace(/```[\s\S]*?```/g, ''), path).not.toMatch(/\]\(\//)
	}
})

test('the index and the pack contain every page', () => {
	const index = llmsIndex()
	const full = llmsFull()
	for (const { markdownPath, path } of docs) {
		expect(index).toContain(`](${absoluteUrl(markdownPath)})`)
		expect(full).toContain(`Canonical: ${absoluteUrl(path)}\n`)
	}
})

test('previous and next follow the order of the pages', () => {
	const [first, second] = docs
	expect(getSiblings(first)).toEqual({
		next: second,
		previous: undefined,
	})
	expect(getSiblings(second).previous).toBe(first)
})

test('the skill archive holds every page and setup file, and matches its digest', async () => {
	const archive = skillArchive()
	const digest = createHash('sha256').update(archive).digest('hex')
	expect(skillIndex()).toContain(`"sha256:${digest}"`)

	const files = await new Bun.Archive(archive).files()
	expect(files.size).toBe(docs.length + Object.keys(setupFiles).length + 1)
	for (const doc of docs) {
		expect(await files.get(`references${doc.markdownPath}`)?.text()).toBe(relativeMarkdown(doc))
	}
})
