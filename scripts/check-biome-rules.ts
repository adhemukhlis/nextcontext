// Fails when Biome has a lint rule that biome.jsonc does not mention. Run: bun scripts/check-biome-rules.ts
// Every rule has its own line there, as a level or, for other frameworks, as a comment.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

type Schema = {
	$defs: Record<
		string,
		{
			properties?: Record<string, unknown>
		}
	>
}

const root = fileURLToPath(new URL('..', import.meta.url))
const groups = [
	'a11y',
	'complexity',
	'correctness',
	'nursery',
	'performance',
	'security',
	'style',
	'suspicious',
]

function read(path: string): string {
	return readFileSync(join(root, path), 'utf8')
}

const schema: Schema = JSON.parse(read('node_modules/@biomejs/biome/configuration_schema.json'))
const rules = groups.flatMap((group) => {
	const definition = Object.entries(schema.$defs).find(([name]) => name.toLowerCase() === group)
	return Object.keys(definition?.[1].properties ?? {})
		.filter((name) => /^(no|use)[A-Z]/.test(name))
		.map((name) => ({
			group,
			name,
		}))
})
if (rules.length === 0) {
	throw new Error('No rules found in the Biome schema')
}

const config = read('biome.jsonc')
const mentioned = new Set(Array.from(config.matchAll(/^\t{4}(?:\/\/ )?"(\w+)":/gm), (match) => match[1]))
const missing = rules.filter((rule) => !mentioned.has(rule.name))
for (const rule of missing) {
	console.error(`biome.jsonc  ${rule.group}/${rule.name} is missing`)
}
if (missing.length > 0) {
	console.error(`\nbiome rules: ${missing.length} missing`)
	process.exit(1)
}
console.info(`biome rules: ${rules.length} ok`)
