import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/** Files of `src/assets/` by the last segment of their URL, `/assets/<name>`. Content pages link them. */
export const setupFiles = {
	'biome-jsonc': 'biome.jsonc',
	'bunfig-toml': 'bunfig.toml',
	'env-example': 'env.example',
	gitignore: 'gitignore',
	'next-config-ts': 'next.config.ts',
	'package-json': 'package.json',
	'release-yaml': 'release.yaml',
	'tsconfig-json': 'tsconfig.json',
	'vercel-json': 'vercel.json',
} as const

const basePath = '/assets/'

export type SetupFile = keyof typeof setupFiles

export function isSetupFile(name: string): name is SetupFile {
	return Object.hasOwn(setupFiles, name)
}

/** Whether a site link points to a raw file instead of a page. */
export function isSetupPath(path: string): boolean {
	return path.startsWith(basePath) && isSetupFile(path.slice(basePath.length))
}

export function readSetupFile(name: SetupFile): string {
	return readFileSync(join(process.cwd(), 'src', 'assets', setupFiles[name]), 'utf8')
}
