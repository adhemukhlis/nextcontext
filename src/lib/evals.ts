import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { preferences } from '../../evals/preferences'

const dir = join(process.cwd(), 'evals')

export type Arm = 'with' | 'without'
/** `clarified` repeats the open tasks with nextcontext, after we clarified the pages that agents skipped. */
export type OpenArm = Arm | 'clarified'

type Run = {
	agent: {
		/** The figures are missing when the run timed out. */
		costUsd?: number
		durationMs?: number
		status: string
		turns?: number
	}
	arm: Arm
	build: boolean
	checks: Record<string, boolean>
	forbidden: string[]
	model: string
	task: string
	/** Open tasks only. A preference is null when the app has no place where it applies. */
	preferences?: Record<string, boolean | null>
	files?: string[]
}

export type Summary = {
	checks: number
	checksPassed: number
	costUsd: number
	forbidden: number
	runs: number
	runsPassed: number
	seconds: number
	timedOut: number
	turns: number
}

function readRuns(round = ''): Run[] {
	const results = join(dir, 'results', round)
	return readdirSync(results)
		.filter((name) => name.endsWith('.json'))
		.map((name) => JSON.parse(readFileSync(join(results, name), 'utf8')) as Run)
}

function median(values: (number | undefined)[]): number {
	const sorted = values.filter((value) => value !== undefined).toSorted((a, b) => a - b)
	const middle = Math.floor(sorted.length / 2)
	return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

function summarize(runs: Run[]): Summary {
	const checks = runs.flatMap((run) => Object.values(run.checks))
	return {
		checks: checks.length,
		checksPassed: checks.filter(Boolean).length,
		costUsd: median(runs.map((run) => run.agent.costUsd)),
		forbidden: runs.filter((run) => run.forbidden.length > 0).length,
		runs: runs.length,
		runsPassed: runs.filter((run) => run.build && run.forbidden.length === 0 && Object.values(run.checks).every(Boolean)).length,
		seconds: median(runs.map((run) => run.agent.durationMs && run.agent.durationMs / 1000)),
		timedOut: runs.filter((run) => run.agent.status === 'timeout').length,
		turns: median(runs.map((run) => run.agent.turns)),
	}
}

const everyRun = readRuns()
const allRuns = everyRun.filter((run) => !run.preferences)
const openRuns = everyRun.filter((run) => run.preferences)
const openArms: Record<OpenArm, Run[]> = {
	clarified: readRuns('round-2'),
	with: openRuns.filter((run) => run.arm === 'with'),
	without: openRuns.filter((run) => run.arm === 'without'),
}

export const evalModels = [
	...new Set(everyRun.map((run) => run.model)),
]

export const evalTotals: Record<Arm, Summary> = {
	with: summarize(allRuns.filter((run) => run.arm === 'with')),
	without: summarize(allRuns.filter((run) => run.arm === 'without')),
}

/** Every task with its results, and the checks that failed in at least one run. */
export const evalTasks = [
	...new Set(allRuns.map((run) => run.task)),
]
	.toSorted()
	.map((task) => {
		const runs = allRuns.filter((run) => run.task === task)
		function failures(arm: Arm, check: string): number {
			return runs.filter((run) => run.arm === arm && !run.checks[check]).length
		}
		return {
			failed: Object.keys(runs[0].checks)
				.map((check) => ({
					check,
					with: failures('with', check),
					without: failures('without', check),
				}))
				.filter((item) => item.with + item.without > 0),
			prompt: readFileSync(join(dir, 'tasks', task, 'prompt.md'), 'utf8').split('\n')[0],
			task,
			with: summarize(runs.filter((run) => run.arm === 'with')),
			without: summarize(runs.filter((run) => run.arm === 'without')),
		}
	})

export type Share = {
	of: number
	yes: number
}

function percent({ of, yes }: Share): number {
	return of === 0 ? 0 : Math.round((yes / of) * 100)
}

/** How often the open apps made the choice that nextcontext makes, where it applies. */
function followed(arm: OpenArm, name?: string): Share {
	const answers = openArms[arm].flatMap((run) => Object.entries(run.preferences ?? {})).filter(([key, answer]) => answer !== null && (!name || key === name))
	return {
		of: answers.length,
		yes: answers.filter(([, answer]) => answer).length,
	}
}

/** Every pair of runs of one task in one arm. */
function pairs(arm: OpenArm): [
	Run,
	Run,
][] {
	const runs = openArms[arm]
	return runs.flatMap((first, index) =>
		runs.slice(index + 1).flatMap(
			(
				second,
			): [
				Run,
				Run,
			][] =>
				first.task === second.task
					? [
							[
								first,
								second,
							],
						]
					: [],
		),
	)
}

/** How often two runs of the same task made the same choice, whichever it was. */
function sameChoices(arm: OpenArm): number {
	const answers = pairs(arm).flatMap(([first, second]) =>
		Object.entries(first.preferences ?? {})
			.map(([name, answer]) => [
				answer,
				second.preferences?.[name] ?? null,
			])
			.filter(([a, b]) => a !== null && b !== null),
	)
	return percent({
		of: answers.length,
		yes: answers.filter(([a, b]) => a === b).length,
	})
}

/** The share of file paths that two runs of the same task have in common. */
function sameFiles(arm: OpenArm): number {
	const shares = pairs(arm).map(([{ files: a = [] }, { files: b = [] }]) => new Set(a).intersection(new Set(b)).size / new Set(a).union(new Set(b)).size)
	return Math.round((shares.reduce((sum, share) => sum + share, 0) / shares.length) * 100)
}

type OpenSummary = Summary & {
	built: number
	followed: number
	sameChoices: number
	sameFiles: number
}

function openArm(arm: OpenArm): OpenSummary {
	return {
		built: openArms[arm].filter((run) => run.build).length,
		followed: percent(followed(arm)),
		sameChoices: sameChoices(arm),
		sameFiles: sameFiles(arm),
		...summarize(openArms[arm]),
	}
}

export const openTasks = [
	...new Set(openRuns.map((run) => run.task)),
].toSorted()

export const openTotals = {
	clarified: openArm('clarified'),
	with: openArm('with'),
	without: openArm('without'),
}

export const preferenceResults = Object.entries(preferences).map(([name, { page }]) => ({
	clarified: followed('clarified', name),
	name,
	page,
	with: followed('with', name),
	without: followed('without', name),
}))
