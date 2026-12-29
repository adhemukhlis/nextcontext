import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

import { getDocs, relativeMarkdown, taskLines } from '@/lib/content'
import { type SetupFile, readSetupFile, setupFiles } from '@/lib/setup-files'
import { absoluteUrl, site } from '@/lib/site'

/** Agent Skills discovery index: https://github.com/cloudflare/agent-skills-discovery-rfc */
const discoverySchema = 'https://schemas.agentskills.io/discovery/0.2.0/schema.json'

export const skill = {
	archivePath: `/.well-known/agent-skills/${site.name}.tar.gz`,
	description: `Rules and complete guides for Next.js ${site.nextVersion} App Router with Cache Components: one recommended way per decision. Use when writing, reviewing or debugging Next.js code, such as routes, data fetching, caching, Server Actions, forms, authentication, proxy.ts, metadata, tests or deployment.`,
	name: site.name,
} as const

function skillMarkdown(): string {
	return `---
name: ${skill.name}
description: "${skill.description}"
license: MIT
metadata:
  version: "${site.contentUpdated}"
  source: ${absoluteUrl('/')}
---

# ${site.name}

Next.js changed after most training data was collected, so do not write it from memory. The files here are normative: one recommended way per decision, checked against the official docs for Next.js ${site.nextVersion}. ${site.disclaimer}

## How to use

1. Find the task below and read the listed files, usually two or three. Do not load them all. A guide that extends another names it in its first lines; read that one too.
2. Follow \`Rules\` and \`Don't\`; adapt the snippets to the project. Files in \`references/guides/\` hold complete code.
3. For an API option that is not covered, search \`node_modules/next/dist/docs/\`.
4. Run the project's lint, typecheck, build and tests before you finish.

The project's own instructions win where they differ. With network access, ${absoluteUrl('/llms.txt')} has the current version; a file is outdated when its \`rev\` differs there.

## Always

- App Router with \`cacheComponents: true\`. No \`dynamic\`, \`revalidate\`, \`fetchCache\` or \`runtime\` exports.
- Cache with \`'use cache'\`; put request-time reads such as \`cookies()\` under \`<Suspense>\`.
- \`proxy.ts\`, not \`middleware.ts\`. \`params\`, \`searchParams\`, \`cookies()\` and \`headers()\` are async.
- Server Components by default. Validate input and check authorization in every Server Action.

## Files by task

${taskLines((path) => `[${path}](references/${path}.md)`)}
`
}

/** Minimal ustar writer: regular files with ASCII names under 100 bytes, and no timestamps, so the output is reproducible. */
function tar(files: Record<string, string>): Buffer {
	const blocks = Object.entries(files).flatMap(([name, text]) => {
		if (name.length > 99) {
			throw new Error(`Archive path is too long: ${name}`)
		}
		const body = Buffer.from(text)
		const header = Buffer.alloc(512)
		function octal(value: number, length: number): string {
			return `${value.toString(8).padStart(length - 1, '0')}\0`
		}
		header.write(name, 0)
		header.write(octal(0o644, 8), 100)
		header.write(octal(0, 8), 108)
		header.write(octal(0, 8), 116)
		header.write(octal(body.length, 12), 124)
		header.write(octal(0, 12), 136)
		header.write(' '.repeat(8), 148)
		header.write('0', 156)
		header.write('ustar\x0000', 257)
		const checksum = header.reduce((sum, byte) => sum + byte, 0)
		header.write(`${checksum.toString(8).padStart(6, '0')}\0 `, 148)
		return [
			header,
			body,
			Buffer.alloc((512 - (body.length % 512)) % 512),
		]
	})
	return Buffer.concat([
		...blocks,
		Buffer.alloc(1024),
	])
}

/** The skill as a .tar.gz: SKILL.md at the root, and every page and setup file under references/. */
export function skillArchive(): Buffer<ArrayBuffer> {
	const references = getDocs().map((doc) => [
		`references${doc.markdownPath}`,
		relativeMarkdown(doc),
	])
	const files = (Object.keys(setupFiles) as SetupFile[]).map((name) => [
		`references/assets/${name}`,
		readSetupFile(name),
	])
	return Buffer.from(
		gzipSync(
			tar({
				'SKILL.md': skillMarkdown(),
				...Object.fromEntries(references),
				...Object.fromEntries(files),
			}),
		),
	)
}

export function skillIndex(): string {
	const index = {
		$schema: discoverySchema,
		skills: [
			{
				description: skill.description,
				digest: `sha256:${createHash('sha256').update(skillArchive()).digest('hex')}`,
				name: skill.name,
				type: 'archive',
				url: skill.archivePath,
			},
		],
	}
	return `${JSON.stringify(index, null, 2)}\n`
}
