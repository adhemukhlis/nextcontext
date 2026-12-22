/**
 * Compiles the production build into one executable: the Bun runtime plus the standalone server,
 * its static assets and `public/`.
 *
 * The Next.js server cannot be bundled into the executable itself, because the build output loads
 * `next` from disk at runtime. So the executable carries the files and unpacks them when it starts.
 *
 * Usage: bun run build && bun scripts/compile.ts [output file]
 */
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const outfile = resolve(process.argv[2] ?? 'nextcontext')
const standalone = resolve('.next/standalone')

function run(command: string, args: string[], cwd?: string): void {
	const { status } = spawnSync(command, args, {
		cwd,
		stdio: 'inherit',
	})
	if (status !== 0) {
		throw new Error(`${command} failed`)
	}
}

if (!existsSync(join(standalone, 'server.js'))) {
	throw new Error('No production build found; run `bun run build` first.')
}
const work = mkdtempSync(join(tmpdir(), 'compile-'))
try {
	const app = join(work, 'app')
	// Keep the relative symlinks of node_modules as they are.
	cpSync(standalone, app, {
		recursive: true,
		verbatimSymlinks: true,
	})
	cpSync('.next/static', join(app, '.next', 'static'), {
		recursive: true,
	})
	cpSync('public', join(app, 'public'), {
		recursive: true,
	})
	run('tar', [
		'-czf',
		join(work, 'app.tar.gz'),
		'-C',
		app,
		'.',
	])
	cpSync(join(import.meta.dirname, 'compile', 'entry.ts'), join(work, 'entry.ts'))
	run(
		process.execPath,
		[
			'build',
			'--compile',
			'--compile-autoload-package-json',
			'--minify',
			'--outfile',
			outfile,
			'./entry.ts',
		],
		work,
	)
} finally {
	rmSync(work, {
		force: true,
		recursive: true,
	})
}
