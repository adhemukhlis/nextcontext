import { describe, expect, test } from 'bun:test'
import { renderToStaticMarkup } from 'react-dom/server'

import { getDocs } from '@/lib/content'
import { Markdown, parseBlocks, renderInline, slugify } from '@/lib/markdown'

function html(text: string): string {
	return renderToStaticMarkup(renderInline(text))
}

describe('parseBlocks', () => {
	test('keeps Markdown syntax inside a code fence as code', () => {
		expect(parseBlocks('```ts\n// - not a list\n\n## not a heading\n```\nAfter')).toEqual([
			{
				code: '// - not a list\n\n## not a heading',
				lang: 'ts',
				type: 'code',
			},
			{
				text: 'After',
				type: 'paragraph',
			},
		])
	})

	test('splits table cells at a pipe, but not at an escaped one', () => {
		expect(parseBlocks('| a | b |\n| --- | --- |\n| `x \\| y` | z |')).toEqual([
			{
				head: [
					'a',
					'b',
				],
				rows: [
					[
						'`x | y`',
						'z',
					],
				],
				type: 'table',
			},
		])
	})

	test('ends a paragraph where a list starts', () => {
		expect(parseBlocks('Lead\n- one\n- two\n1. first').map(({ type }) => type)).toEqual([
			'paragraph',
			'list',
			'list',
		])
	})
})

test('renders a note as a blockquote, apart from the paragraph before it', () => {
	expect(
		renderToStaticMarkup(
			Markdown({
				source: 'Run it.\n> Keep `a`\n> off.\n> - one',
			}),
		),
	).toBe('<p>Run it.</p><blockquote><p>Keep <code>a</code> off.</p><ul><li>one</li></ul></blockquote>')
})

describe('renderInline', () => {
	test('escapes HTML', () => {
		expect(html('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;')
	})

	test('renders code inside bold text and leaves asterisks inside code alone', () => {
		expect(html('**use `cache`** and `a ** b`')).toBe('<strong>use <code>cache</code></strong> and <code>a ** b</code>')
	})

	test('protects external links', () => {
		expect(html('[docs](https://nextjs.org)')).toBe('<a href="https://nextjs.org" rel="noopener noreferrer">docs</a>')
	})
})

test('every heading of a page has its own id', () => {
	for (const { body, path } of getDocs()) {
		const ids = parseBlocks(body).flatMap((block) =>
			block.type === 'heading'
				? [
						slugify(block.text),
					]
				: [],
		)
		expect(ids, path).toEqual([
			...new Set(ids),
		])
	}
})
