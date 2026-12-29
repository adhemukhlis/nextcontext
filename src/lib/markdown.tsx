import { PageLink } from '@/components/page-link'
import { isSetupPath } from '@/lib/setup-files'

import type { ReactNode } from 'react'

/**
 * Minimal Markdown renderer for trusted, in-repo content.
 * Supports: ##/### headings, paragraphs, flat - and 1. lists, GFM tables,
 * > notes with paragraphs and lists, fenced code, inline `code`, **bold** and
 * [links](url). Output is React elements, so nothing is injected as raw HTML.
 */

type Block =
	| {
			type: 'heading'
			level: 2 | 3
			text: string
	  }
	| {
			type: 'paragraph'
			text: string
	  }
	| {
			type: 'note'
			blocks: Block[]
	  }
	| {
			type: 'list'
			ordered: boolean
			items: string[]
	  }
	| {
			type: 'table'
			head: string[]
			rows: string[][]
	  }
	| {
			type: 'code'
			lang: string
			code: string
	  }

function isTableRow(line: string): boolean {
	return line.trim().startsWith('|')
}

function isBlockStart(line: string): boolean {
	return /^(#{2,3} |```|\s*[-*] |\s*\d+\. |\||> )/.test(line)
}

function splitRow(line: string): string[] {
	return line
		.trim()
		.replace(/^\||\|$/g, '')
		.split(/(?<!\\)\|/)
		.map((cell) => cell.trim().replace(/\\\|/g, '|'))
}

export function parseBlocks(source: string): Block[] {
	const lines = source.replace(/\r\n/g, '\n').split('\n')
	const blocks: Block[] = []
	let i = 0
	while (i < lines.length) {
		const line = lines[i]
		if (!line.trim()) {
			i++
		} else if (line.startsWith('```')) {
			const lang = line.slice(3).trim()
			const code: string[] = []
			for (i++; i < lines.length && !lines[i].startsWith('```'); i++) {
				code.push(lines[i])
			}
			blocks.push({
				code: code.join('\n'),
				lang,
				type: 'code',
			})
			i++
		} else if (/^#{2,3} /.test(line)) {
			const level = line.startsWith('### ') ? 3 : 2
			blocks.push({
				level,
				text: line.slice(level + 1).trim(),
				type: 'heading',
			})
			i++
		} else if (isTableRow(line)) {
			const rows: string[][] = []
			for (; i < lines.length && isTableRow(lines[i]); i++) {
				rows.push(splitRow(lines[i]))
			}
			const [head = [], , ...body] = rows
			blocks.push({
				head,
				rows: body,
				type: 'table',
			})
		} else if (line.startsWith('> ')) {
			const note: string[] = []
			for (; i < lines.length && lines[i].startsWith('> '); i++) {
				note.push(lines[i].slice(2))
			}
			blocks.push({
				blocks: parseBlocks(note.join('\n')),
				type: 'note',
			})
		} else if (/^\s*([-*]|\d+\.) /.test(line)) {
			const ordered = /^\s*\d+\. /.test(line)
			const pattern = ordered ? /^\s*\d+\. / : /^\s*[-*] /
			const items: string[] = []
			for (; i < lines.length && pattern.test(lines[i]); i++) {
				items.push(lines[i].replace(pattern, ''))
			}
			blocks.push({
				items,
				ordered,
				type: 'list',
			})
		} else {
			const text: string[] = []
			for (; i < lines.length && lines[i].trim() && !isBlockStart(lines[i]); i++) {
				text.push(lines[i].trim())
			}
			blocks.push({
				text: text.join(' '),
				type: 'paragraph',
			})
		}
	}
	return blocks
}

export function slugify(text: string): string {
	return text
		.toLowerCase()
		.replace(/[`*]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '')
}

const inlinePattern = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)\s]+\))/g

export function renderInline(text: string): ReactNode[] {
	const nodes: ReactNode[] = []
	let last = 0
	for (const match of text.matchAll(inlinePattern)) {
		const [token] = match
		const index = match.index ?? 0
		if (index > last) {
			nodes.push(text.slice(last, index))
		}
		if (token.startsWith('`')) {
			nodes.push(<code key={index}>{token.slice(1, -1)}</code>)
		} else if (token.startsWith('**')) {
			nodes.push(<strong key={index}>{renderInline(token.slice(2, -2))}</strong>)
		} else {
			const [, label = '', href = ''] = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token) ?? []
			const external = /^https?:\/\//.test(href)
			nodes.push(
				external || isSetupPath(href) ? (
					<a
						href={href}
						key={index}
						rel={external ? 'noopener noreferrer' : undefined}>
						{renderInline(label)}
					</a>
				) : (
					<PageLink
						key={index}
						path={href}>
						{renderInline(label)}
					</PageLink>
				),
			)
		}
		last = index + token.length
	}
	if (last < text.length) {
		nodes.push(text.slice(last))
	}
	return nodes
}

function renderBlock(block: Block, key: number): ReactNode {
	switch (block.type) {
		case 'heading': {
			const Tag = block.level === 2 ? 'h2' : 'h3'
			return (
				<Tag
					id={slugify(block.text)}
					key={key}>
					{renderInline(block.text)}
				</Tag>
			)
		}
		case 'paragraph':
			return <p key={key}>{renderInline(block.text)}</p>
		case 'note':
			return <blockquote key={key}>{block.blocks.map(renderBlock)}</blockquote>
		case 'list': {
			const Tag = block.ordered ? 'ol' : 'ul'
			return (
				<Tag key={key}>
					{block.items.map((item, i) => (
						// biome-ignore lint/suspicious/noArrayIndexKey: static content, order never changes
						<li key={i}>{renderInline(item)}</li>
					))}
				</Tag>
			)
		}
		case 'table':
			return (
				<div
					className="table-wrap"
					key={key}>
					<table>
						<thead>
							<tr>
								{block.head.map((cell) => (
									<th key={cell}>{renderInline(cell)}</th>
								))}
							</tr>
						</thead>
						<tbody>
							{block.rows.map((row, r) => (
								// biome-ignore lint/suspicious/noArrayIndexKey: static content, order never changes
								<tr key={r}>
									{row.map((cell, c) => (
										// biome-ignore lint/suspicious/noArrayIndexKey: static content, order never changes
										<td key={c}>{renderInline(cell)}</td>
									))}
								</tr>
							))}
						</tbody>
					</table>
				</div>
			)
		case 'code':
			return (
				<pre
					data-lang={block.lang || undefined}
					key={key}>
					<code>{block.code}</code>
				</pre>
			)
	}
}

export function Markdown({ source }: { source: string }): ReactNode {
	return parseBlocks(source).map(renderBlock)
}
