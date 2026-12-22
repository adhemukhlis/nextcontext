/** Entry of the executable that `scripts/compile.ts` builds: unpack the app, then start its server. */
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// Written next to this file by the build.
import archive from './app.tar.gz' with { type: 'file' }

const dir = mkdtempSync(join(tmpdir(), 'nextcontext-'))
process.on('exit', () =>
	rmSync(dir, {
		force: true,
		recursive: true,
	}),
)
await new Bun.Archive(await Bun.file(archive).bytes()).extract(dir)
await import(join(dir, 'server.js'))
