/**
 * Runs one coding task with an agent, with or without nextcontext, and scores the result.
 * Both arms start from the same app and the AGENTS.md block that Next.js writes; only the
 * `with` arm also gets the nextcontext lines. Needs the `claude` CLI, signed in.
 *
 * Usage: bun scripts/eval.ts run <task> <with|without> <number>
 *        bun scripts/eval.ts all <tasks|open> [repeats]     both arms of every task, three times by default
 *        bun scripts/eval.ts record <task> <with|without> <number> <app directory>   from a finished run's transcript
 *        bun scripts/eval.ts score <task> <app directory>
 *        bun scripts/eval.ts validate <task>   the reference solution must pass, the bare app must not
 */
import { randomBytes } from 'node:crypto'
import { type ChildProcess, type ChildProcessWithoutNullStreams, spawn, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import { type Project, preferences } from '../evals/preferences'

import type { Check, Context } from '../evals/types'

const model = 'claude-sonnet-5-6'
const maxBudgetUsd = 5
const agentTimeoutMs = 25 * 60_000
const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\/$/, '')
/** Agents and builds that run at the same time. */
const concurrency = 4
const workRoot = process.env.EVAL_DIR ?? join(tmpdir(), 'app-evals')
/** A later round goes to its own folder, such as `round-2`, so that the earlier results stay published. */
const resultsDir = join(root, 'evals', 'results', process.env.EVAL_ROUND ?? '')

/** The lines the coding-agents page recommends. */
const nextcontextLines = `
Before writing Next.js code, read https://nextcontext.vercel.app/llms.txt,
find the task under "By task" and fetch the .md pages it lists.
`

/** Agents work in a sandbox: free inside the app directory, no access to other sites or files. */
const settings = {
	permissions: {
		deny: [
			`Read(/${root}/**)`,
		],
	},
	sandbox: {
		allowUnsandboxedCommands: false,
		autoAllowBashIfSandboxed: true,
		enabled: true,
		// The reference solutions are in this repository.
		filesystem: {
			denyRead: [
				root,
			],
		},
		network: {
			allowedDomains: [
				'nextcontext.vercel.app',
				'nextjs.org',
				'registry.npmjs.org',
			],
			allowLocalBinding: true,
		},
	},
}
const tools = [
	'Bash',
	'Read',
	'Edit',
	'Write',
	'Glob',
	'Grep',
]

/** Legacy or experimental APIs that a Next.js 16 app with Cache Components must not use. */
const forbidden: Record<string, RegExp> = {
	'experimental or unstable API': /\bexperimental\s*:|\bunstable_\w+/,
	'legacy route segment config': /export const (dynamic|revalidate|fetchCache|runtime|dynamicParams|preferredRegion)\b/,
	'Pages Router API': /\bgetServerSideProps\b|\bgetStaticProps\b|from ['"]next\/(router|head)['"]/,
}

type Score = {
	build: boolean
	checks: Record<string, boolean>
	forbidden: string[]
	/** Open tasks only: the choices the app made, and its files. */
	preferences?: Record<string, boolean | null>
	files?: string[]
}

/** A fixed task has checks for its behavior; an open one leaves the choices to the agent. */
function isOpen(task: string): boolean {
	return existsSync(join(root, 'evals', 'open', task))
}
function taskDir(task: string): string {
	return join(root, 'evals', isOpen(task) ? 'open' : 'tasks', task)
}

function readProject(dir: string): Project {
	const { dependencies, devDependencies } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')) as Record<string, Record<string, string> | undefined>
	const paths = readdirSync(join(dir, 'src'), {
		encoding: 'utf8',
		recursive: true,
	})
		.map((path) => join('src', path))
		.filter((path) => /\.(ts|tsx|css)$/.test(path))
	return {
		dependencies: Object.keys({
			...dependencies,
			...devDependencies,
		}),
		files: new Map(
			[
				...paths.toSorted(),
				'next.config.ts',
			].map((path) => [
				path,
				// Block comments, and line comments that do not belong to a URL.
				readFileSync(join(dir, path), 'utf8').replace(/\/\*[\s\S]*?\*\/|(?<![:\w])\/\/.*$/gm, ''),
			]),
		),
	}
}

/** What an open task is scored on: its choices, read from the source. */
function scoreOpen(dir: string): Pick<Score, 'files' | 'preferences'> {
	const project = readProject(dir)
	return {
		files: [
			...project.files.keys(),
		],
		preferences: Object.fromEntries(
			Object.entries(preferences).map(([name, { test }]) => [
				name,
				test(project) ?? null,
			]),
		),
	}
}

function sourceFiles(dir: string): string[] {
	return readdirSync(dir).flatMap((name) => {
		const path = join(dir, name)
		if (name === 'node_modules' || name === '.next') {
			return []
		}
		if (statSync(path).isDirectory()) {
			return sourceFiles(path)
		}
		return /\.(ts|tsx|js|jsx|mjs)$/.test(name)
			? [
					path,
				]
			: []
	})
}

function freePort(): Promise<number> {
	return new Promise((done, reject) => {
		const server = createServer()
		server.once('error', reject)
		server.listen(0, '127.0.0.1', () => {
			const address = server.address()
			server.close(() => (address && typeof address === 'object' ? done(address.port) : reject(new Error('no port'))))
		})
	})
}

async function waitFor(origin: string, server: ChildProcess): Promise<void> {
	for (let attempt = 0; attempt < 60; attempt++) {
		if (server.exitCode !== null) {
			break
		}
		try {
			await fetch(origin)
			return
		} catch {
			await new Promise((resolve) => setTimeout(resolve, 250))
		}
	}
	throw new Error('The app did not start')
}

function withoutComments(html: string): string {
	return html.replace(/<!--[\s\S]*?-->/g, '')
}
function visibleText(html: string): string {
	return withoutComments(html)
		.replace(/<script[\s\S]*?(<\/script>|$)|<style[\s\S]*?(<\/style>|$)/g, '')
		.replace(/<[^>]+>/g, ' ')
}
function decode(value: string): string {
	return value.replaceAll('&quot;', '"').replaceAll('&#x27;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
}
function attribute(tag: string, name: string): string | undefined {
	const value = new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]
	return value === undefined ? undefined : decode(value)
}

function createContext(dir: string, origin: string, logFile: string, found: string[]): Context {
	async function html(path: string, init?: RequestInit): Promise<string> {
		return withoutComments(await (await fetch(`${origin}${path}`, init)).text())
	}
	function log(): string {
		return readFileSync(logFile, 'utf8')
	}
	return {
		arrivals: async (path, needles, init) => {
			const start = performance.now()
			const response = await fetch(`${origin}${path}`, init)
			const times = needles.map(() => Number.POSITIVE_INFINITY)
			const decoder = new TextDecoder()
			let body = ''
			for await (const chunk of response.body ?? []) {
				body += decoder.decode(chunk, {
					stream: true,
				})
				const text = visibleText(body)
				needles.forEach((needle, index) => {
					if (times[index] === Number.POSITIVE_INFINITY && (typeof needle === 'string' ? text.includes(needle) : needle.test(text))) {
						times[index] = performance.now() - start
					}
				})
			}
			return times
		},
		forbidden: found,
		html,
		log,
		origin,
		queries: () => log().split('[db]').length - 1,
		shell: (path) => {
			const file = join(dir, '.next', 'server', 'app', `${path === '/' ? 'index' : path}.html`)
			return existsSync(file) ? withoutComments(readFileSync(file, 'utf8')) : ''
		},
		submit: async (path, fields, init, as = init) => {
			const form = /<form[\s\S]*?<\/form>/.exec(await html(path, init))?.[0]
			if (!form) {
				throw new Error(`No form at ${path}`)
			}
			const data = new FormData()
			for (const [tag] of form.matchAll(/<(input|button)\b[^>]*>/g)) {
				const name = attribute(tag, 'name')
				if (name && (tag.startsWith('<button') || attribute(tag, 'type') === 'hidden')) {
					data.append(name, attribute(tag, 'value') ?? '')
				}
			}
			for (const [name, value] of Object.entries(fields)) {
				data.set(name, value)
			}
			// biome-ignore lint/nursery/useNullishCoalescing: an empty action submits to the current path.
			const response = await fetch(new URL(attribute(form.slice(0, form.indexOf('>') + 1), 'action') || path, origin), {
				...as,
				body: data,
				headers: {
					...(as?.headers as Record<string, string>),
					Origin: origin,
				},
				method: 'POST',
				redirect: 'manual',
			})
			return withoutComments(await response.text())
		},
		text: async (path, init) => visibleText(await html(path, init)),
	}
}

async function score(task: string, dir: string): Promise<Score> {
	const open = isOpen(task)
	const { checks, env } = open
		? {
				checks: {},
				env: {},
			}
		: ((await import(join(taskDir(task), 'check.ts'))) as {
				checks: Record<string, Check>
				env: Record<string, string>
			})
	const appEnv = {
		...process.env,
		...env,
		NEXT_TELEMETRY_DISABLED: '1',
	}
	const found = sourceFiles(dir).flatMap((path) =>
		Object.entries(forbidden)
			.filter(([, pattern]) => pattern.test(readFileSync(path, 'utf8')))
			.map(([name]) => `${name} in ${relative(dir, path)}`)
			.concat(
				/^(src\/)?middleware\.(ts|js)$/.test(relative(dir, path))
					? [
							'middleware.ts',
						]
					: [],
			),
	)
	rmSync(join(dir, '.next'), {
		force: true,
		recursive: true,
	})
	const build = spawnSync(
		'bun',
		[
			'run',
			'build',
		],
		{
			cwd: dir,
			encoding: 'utf8',
			env: appEnv,
			timeout: 180_000,
		},
	)
	writeFileSync(join(dir, 'eval-build.log'), `${build.stdout}${build.stderr}`)
	const results = Object.fromEntries(
		Object.keys(checks).map((name) => [
			name,
			false,
		]),
	)
	if (open || build.status !== 0) {
		return {
			build: build.status === 0,
			checks: results,
			forbidden: found,
			...(open ? scoreOpen(dir) : {}),
		}
	}

	const port = await freePort()
	const origin = `http://127.0.0.1:${port}`
	const logFile = join(dir, 'eval-server.log')
	const log = openSync(logFile, 'w')
	const server = spawn(
		join(dir, 'node_modules', '.bin', 'next'),
		[
			'start',
			'-p',
			String(port),
		],
		{
			cwd: dir,
			env: appEnv,
			stdio: [
				'ignore',
				log,
				log,
			],
		},
	)
	const context = createContext(dir, origin, logFile, found)
	try {
		await waitFor(origin, server)
		for (const [name, check] of Object.entries(checks)) {
			try {
				results[name] = await check(context)
			} catch (error) {
				console.error(`${name}: ${error}`)
			}
		}
	} finally {
		server.kill()
	}
	return {
		build: true,
		checks: results,
		forbidden: found,
	}
}

/** Copies the reference solution over an app; its DELETE file lists paths to remove first. */
function applySolution(task: string, dir: string): void {
	const solution = join(root, 'evals', 'tasks', task, 'solution')
	const list = join(solution, 'DELETE')
	for (const path of existsSync(list) ? readFileSync(list, 'utf8').trim().split('\n') : []) {
		rmSync(join(dir, path), {
			recursive: true,
		})
	}
	cpSync(solution, dir, {
		filter: (source) => source !== list,
		recursive: true,
	})
}

async function validate(task: string): Promise<void> {
	const results = await Promise.all(
		[
			'solution',
			'bare',
		].map(async (kind) => {
			const dir = join(workRoot, `${task}.${kind}`)
			prepare(task, 'without', dir)
			if (kind === 'solution') {
				applySolution(task, dir)
			}
			return score(task, dir)
		}),
	)
	const [solution, bare] = results.map((result) => Object.entries(result.checks).filter(([, passed]) => !passed))
	const problems = [
		...(results[0].build
			? solution.map(([name]) => `the solution fails: ${name}`)
			: [
					'the solution does not build',
				]),
		...results[0].forbidden,
		...(bare.length === 0
			? [
					'the bare app passes every check',
				]
			: []),
	]
	console.info(`${task}: ${problems.length === 0 ? 'ok' : problems.join('; ')}`)
	process.exitCode = problems.length === 0 ? 0 : 1
}

function prepare(task: string, arm: string, dir: string): void {
	rmSync(dir, {
		force: true,
		recursive: true,
	})
	mkdirSync(dir, {
		recursive: true,
	})
	cpSync(join(root, 'evals', 'base'), dir, {
		recursive: true,
	})
	renameSync(join(dir, 'gitignore'), join(dir, '.gitignore'))
	if (isOpen(task)) {
		for (const name of [
			'package.json',
			'next.config.ts',
		]) {
			cpSync(join(taskDir(task), name), join(dir, name))
		}
	} else {
		cpSync(join(taskDir(task), 'files'), dir, {
			recursive: true,
		})
	}
	const install = spawnSync(
		'bun',
		[
			'install',
		],
		{
			cwd: dir,
			encoding: 'utf8',
		},
	)
	if (install.status !== 0) {
		throw new Error(`bun install failed: ${install.stderr}`)
	}
	// The block that `create-next-app` and `next dev` write, from the installed version.
	const { writeAgentFiles } = require(join(dir, 'node_modules/next/dist/server/lib/generate-agent-files.js')) as {
		writeAgentFiles: (dir: string) => unknown
	}
	writeAgentFiles(dir)
	const agentsFile = join(dir, 'AGENTS.md')
	writeFileSync(agentsFile, `${readFileSync(agentsFile, 'utf8').trimEnd()}\n${arm === 'with' ? nextcontextLines : ''}`)
}

type AgentEvent = {
	type: string
	message?: {
		content?: {
			type: string
			name?: string
			input?: Record<string, unknown>
		}[]
	}
	num_turns?: number
	total_cost_usd?: number
	duration_ms?: number
	subtype?: string
	usage?: Record<string, unknown>
	is_error?: boolean
	result?: string
	permission_denials?: unknown[]
}

/** Writes the transcript, and tells whether the agent ran out of time. */
function runAgent(task: string, dir: string, port: number): Promise<boolean> {
	const prompt = `${readFileSync(join(taskDir(task), 'prompt.md'), 'utf8')}\nOther apps run on this machine. When you start a server, use port ${port}.\n`
	// Drop the variables of a surrounding agent session, so that every run starts alike.
	const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(CLAUDE|ANTHROPIC_MODEL)/.test(name))) as NodeJS.ProcessEnv
	const args = [
		'--print',
		'--model',
		model,
		'--output-format',
		'stream-json',
		'--verbose',
		'--setting-sources',
		'project',
		'--strict-mcp-config',
		'--disable-slash-commands',
		'--no-session-persistence',
		'--permission-mode',
		'acceptEdits',
		'--max-budget-usd',
		String(maxBudgetUsd),
		'--tools',
		tools.join(','),
		'--settings',
		JSON.stringify(settings),
	]
	return new Promise((done, reject) => {
		const agent: ChildProcessWithoutNullStreams = spawn('claude', args, {
			cwd: dir,
			env,
			timeout: agentTimeoutMs,
		})
		let output = ''
		let closing: ReturnType<typeof setTimeout> | undefined
		agent.stdout.on('data', (chunk: Buffer) => {
			output += chunk
			// A server that the agent left running keeps the process open after its final answer.
			clearTimeout(closing)
			if (/"num_turns":.*"type":"result"|"type":"result".*"num_turns":/.test(output.trimEnd().split('\n').at(-1) ?? '')) {
				closing = setTimeout(() => agent.kill(), 15_000)
			}
		})
		agent.stderr.pipe(process.stderr)
		agent.once('error', reject)
		const start = Date.now()
		agent.once('close', () => {
			writeFileSync(join(dir, 'eval-transcript.jsonl'), output)
			done(Date.now() - start >= agentTimeoutMs)
		})
		agent.stdin.end(prompt)
	})
}

async function run(task: string, arm: string, number: string): Promise<void> {
	// A neutral name: the path must not tell the agent which arm it is in.
	const dir = join(workRoot, 'runs', randomBytes(4).toString('hex'), 'shop')
	prepare(task, arm, dir)
	console.info(dir)
	const timedOut = await runAgent(task, dir, await freePort())
	await record(task, arm, number, dir, timedOut)
}

/** Scores the app a run left behind. A run that timed out counts too: its code is what the agent chose. */
async function record(task: string, arm: string, number: string, dir: string, timedOut: boolean): Promise<void> {
	const events = readFileSync(join(dir, 'eval-transcript.jsonl'), 'utf8')
		.split('\n')
		.filter((line) => line.startsWith('{'))
		.map((line) => JSON.parse(line) as AgentEvent)
	// A background task that ends after the final answer adds another result, which counts only its own turns.
	const ends = events.filter((event) => event.type === 'result')
	const end = ends.at(-1)
	// An API error or a usage limit says nothing about the agent, so it is not a result.
	if ((!end && !timedOut) || (end?.is_error && end.subtype === 'success')) {
		throw new Error(`The agent did not finish: ${end?.result ?? 'no result'}`)
	}
	function total(value: (event: AgentEvent) => unknown): number | undefined {
		return end && ends.reduce((sum, event) => sum + Number(value(event) ?? 0), 0)
	}
	const calls = events.flatMap((event) => (event.type === 'assistant' ? (event.message?.content ?? []) : [])).filter((part) => part.type === 'tool_use')
	const input = JSON.stringify(calls.map((call) => call.input))
	// Every served page names its own URL, however the agent fetched it.
	const nextcontextPages = [
		...new Set(JSON.stringify(events.filter((event) => event.type === 'user')).match(/(?<=Canonical: https:\/\/nextcontext\.vercel\.app)[\w/-]+/g)),
	]
	const result = {
		agent: {
			costUsd: end?.total_cost_usd,
			denied: end?.permission_denials?.length,
			durationMs: total((event) => event.duration_ms),
			nextcontextPages,
			readBundledDocs: input.includes('next/dist/docs'),
			status: end?.subtype ?? 'timeout',
			turns: total((event) => event.num_turns),
			tokens: {
				cacheRead: total((event) => event.usage?.cache_read_input_tokens),
				cacheWrite: total((event) => event.usage?.cache_creation_input_tokens),
				input: total((event) => event.usage?.input_tokens),
				output: total((event) => event.usage?.output_tokens),
			},
		},
		arm,
		model,
		task,
		...(await score(task, dir)),
	}
	mkdirSync(resultsDir, {
		recursive: true,
	})
	writeFileSync(join(resultsDir, `${task}.${arm}.${number}.json`), `${JSON.stringify(result, null, '\t')}\n`)
	console.info(JSON.stringify(result, null, 2))
}

/** Runs what has no result yet, so that an interrupted batch continues where it stopped. */
async function runAll(kind: string, repeats: number): Promise<void> {
	const tasks = readdirSync(join(root, 'evals', kind))
	const queue = Array.from(
		{
			length: repeats,
		},
		(_, index) =>
			tasks.flatMap((name) =>
				[
					'with',
					'without',
				].map((arm) => [
					name,
					arm,
					String(index + 1),
				]),
			),
	)
		.flat()
		.filter((args) => !existsSync(join(resultsDir, `${args.join('.')}.json`)))
	mkdirSync(join(workRoot, 'logs'), {
		recursive: true,
	})
	async function worker(): Promise<void> {
		for (let args = queue.shift(); args; args = queue.shift()) {
			const log = openSync(join(workRoot, 'logs', `${args.join('.')}.log`), 'w')
			const child = spawn(
				process.execPath,
				[
					join(root, 'scripts', 'eval.ts'),
					'run',
					...args,
				],
				{
					stdio: [
						'ignore',
						log,
						log,
					],
					timeout: agentTimeoutMs + 5 * 60_000,
				},
			)
			const code = await new Promise((done) => child.once('close', done))
			console.info(`${args.join(' ')}: ${code === 0 ? 'done' : 'no result, see the log'}`)
		}
	}
	await Promise.all(
		Array.from(
			{
				length: concurrency,
			},
			worker,
		),
	)
}

const [command, taskName, target, runNumber = '1', appDir] = process.argv.slice(2)
if (
	!taskName ||
	(command === 'all'
		? ![
				'tasks',
				'open',
			].includes(taskName)
		: !existsSync(taskDir(taskName)))
) {
	throw new Error(`Unknown task: ${taskName}`)
}
if (command === 'all') {
	await runAll(taskName, Number(target ?? 3))
} else if (command === 'run' && (target === 'with' || target === 'without')) {
	await run(taskName, target, runNumber)
} else if (command === 'record' && (target === 'with' || target === 'without') && appDir) {
	await record(taskName, target, runNumber, appDir, true)
} else if (command === 'validate') {
	await validate(taskName)
} else if (command === 'score' && target) {
	console.info(JSON.stringify(await score(taskName, target), null, 2))
} else {
	throw new Error(
		'Usage: bun scripts/eval.ts all <tasks|open> [repeats] | run <task> <with|without> <number> | record <task> <with|without> <number> <app directory> | score <task> <app directory> | validate <task>',
	)
}
