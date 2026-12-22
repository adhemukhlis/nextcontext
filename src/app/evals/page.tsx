import Link from 'next/link'

import { JsonLd } from '@/components/json-ld'
import { type Arm, type Share, type Summary, evalModels, evalTasks, evalTotals, openTasks, openTotals, preferenceResults } from '@/lib/evals'
import { absoluteUrl, site } from '@/lib/site'

import type { Metadata, Route } from 'next'
import type { ReactNode } from 'react'

const title = 'Does it help?'
const description = `What changes when a coding agent reads ${site.name} before it writes Next.js ${site.nextVersion} code, measured with and without it.`
const arms: readonly Arm[] = [
	'with',
	'without',
]

export const metadata: Metadata = {
	alternates: {
		canonical: '/evals',
	},
	description,
	openGraph: {
		description,
		title,
		type: 'article',
		url: '/evals',
	},
	title,
}

type Row<T> = {
	format: (summary: T) => string
	label: string
}

const openRows: Row<(typeof openTotals)['with']>[] = [
	{
		format: ({ followed }) => `${followed}%`,
		label: `Followed a ${site.name} preference, where it applies`,
	},
	{
		format: ({ sameChoices }) => `${sameChoices}%`,
		label: 'Same choice in two runs of one task',
	},
	{
		format: ({ sameFiles }) => `${sameFiles}%`,
		label: 'Same file paths in two runs of one task',
	},
	{
		format: ({ built, runs }) => `${built} of ${runs}`,
		label: 'Apps that build',
	},
	{
		format: ({ forbidden, runs }) => `${forbidden} of ${runs}`,
		label: 'Apps with a legacy or experimental API',
	},
	{
		format: ({ runs, timedOut }) => `${timedOut} of ${runs}`,
		label: 'Runs that hit the time limit',
	},
]

const fixedRows: Row<Summary>[] = [
	{
		format: ({ runs, runsPassed }) => `${runsPassed} of ${runs}`,
		label: 'Apps that pass every check',
	},
	{
		format: ({ checks, checksPassed }) => `${checksPassed} of ${checks}`,
		label: 'Checks passed',
	},
	{
		format: ({ runs, timedOut }) => `${timedOut} of ${runs}`,
		label: 'Runs that hit the time limit',
	},
	{
		format: ({ seconds }) => `${Math.round(seconds)} s`,
		label: 'Median time',
	},
	{
		format: ({ costUsd }) => `$${costUsd.toFixed(2)}`,
		label: 'Median cost at API prices',
	},
]

function share({ of, yes }: Share): string {
	return of === 0 ? '–' : `${yes} of ${of}`
}

function ResultTable<T>({ head, rows, totals }: { head: string; rows: Row<T>[]; totals: Record<Arm, T> }): ReactNode {
	return (
		<div className="table-wrap">
			<table>
				<thead>
					<tr>
						<th>{head}</th>
						<th>With</th>
						<th>Without</th>
					</tr>
				</thead>
				<tbody>
					{rows.map(({ format, label }) => (
						<tr key={label}>
							<td>{label}</td>
							{arms.map((arm) => (
								<td key={arm}>{format(totals[arm])}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</div>
	)
}

// The findings, limits and corrections describe the runs in evals/results. Rewrite them after a new batch.
export default function EvalsPage(): ReactNode {
	return (
		<article className="doc">
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'TechArticle',
					description,
					headline: title,
					url: absoluteUrl('/evals'),
				}}
			/>
			<h1>{title}</h1>
			<p className="lead">{description}</p>
			<p className="meta">
				{evalModels.join(', ')} · {evalTotals.with.runs + evalTotals.without.runs + openTotals.with.runs + openTotals.without.runs} runs · 2026-12-22
			</p>
			<h2 id="findings">Findings</h2>
			<ul>
				<li>
					<strong>Agents follow our preferences more often</strong>: {openTotals.with.followed}% of the time with {site.name}, {openTotals.without.followed}% without.
				</li>
				<li>
					<strong>Their apps did not become more alike.</strong> Two runs of one task agreed slightly less often with {site.name} than without.
				</li>
				<li>
					<strong>Their code did not become more correct.</strong> On tasks with one right behaviour, both arms pass almost everything.
				</li>
				<li>
					<strong>One result went against us</strong>: every recipe app built with {site.name} turned on an experimental option, <code>isrFlushToDisk</code>, which our pages do not
					mention and our rules forbid. They cached their in-memory data, as we advise, and used the option to keep it off the disk. The apps built without it cached nothing.
				</li>
			</ul>
			<p>A preference is taste, not correctness: Next.js allows several ways, and we picked one. Following it does not make an app better.</p>

			<h2 id="open-tasks">Open tasks</h2>
			<p>
				{openTasks.length} prompts describe a site ({openTasks.join(', ')}) and leave the technical choices to the agent. We read those choices from the source code.
			</p>
			<ResultTable
				head="Open tasks"
				rows={openRows}
				totals={openTotals}
			/>
			<h3 id="preferences">Each preference</h3>
			<p>Apps that made our choice, out of the apps where it applies.</p>
			<div className="table-wrap">
				<table>
					<thead>
						<tr>
							<th>Preference</th>
							<th>With</th>
							<th>Without</th>
						</tr>
					</thead>
					<tbody>
						{preferenceResults.map((preference) => (
							<tr key={preference.name}>
								<td>
									<Link href={`/${preference.page}` as Route}>{preference.name}</Link>
								</td>
								{arms.map((arm) => (
									<td key={arm}>{share(preference[arm])}</td>
								))}
							</tr>
						))}
					</tbody>
				</table>
			</div>

			<h2 id="fixed-tasks">Fixed tasks</h2>
			<p>{evalTasks.length} tasks ask for one behaviour, such as a webhook or a language switch. Automated checks send requests to the production build.</p>
			<ResultTable
				head="Fixed tasks"
				rows={fixedRows}
				totals={evalTotals}
			/>
			{evalTasks.flatMap(({ failed, task }) =>
				failed.map(({ check, ...failures }) => (
					<p key={`${task} ${check}`}>
						Failed in <code>{task}</code>: “{check}”, {failures.with} with and {failures.without} without.
					</p>
				)),
			)}

			<h2 id="method">Method</h2>
			<ul>
				<li>
					Both arms start from the same app and the <code>AGENTS.md</code> that Next.js writes, which points to its bundled docs. The “with” arm gets two more lines, from{' '}
					<Link href="/quality/coding-agents">Coding Agents</Link>.
				</li>
				<li>Each task runs three times per arm, in a new directory, in a sandbox that reaches only this site, nextjs.org and the npm registry.</li>
				<li>Prompts, checks and preferences were settled before the runs they score, except for the corrections below.</li>
				<li>A run that hits the time limit is scored on the code it left. The limit was 15 minutes for fixed tasks and 25 for open ones.</li>
			</ul>

			<h2 id="limits">Limits</h2>
			<ul>
				<li>One model, and {openTotals.with.runs} open apps per arm: read the percentages as a direction.</li>
				<li>We wrote the preferences, the tasks and the checks.</li>
				<li>The runs read the site as it was that day. We have since clarified pages that agents skipped, and have not measured the effect.</li>
				<li>Four agents ran at once, and some waited for a test server that the sandbox kept them from stopping. Do not read much into the times or the runs that hit the limit.</li>
				<li>Checks read source code, not intent. Both open tasks have one shared password in an environment variable, so no app had a stored password to hash.</li>
			</ul>

			<h2 id="corrections">Corrections</h2>
			<ul>
				<li>
					After the runs, we found that one check contradicted our own page: it counted an <code>actions.ts</code> beside its page as a miss. Fixing it for both arms moved the totals
					from 67% to 69% with, and from 28% to 29% without.
				</li>
				<li>
					The first prompts of <code>dashboard</code> and <code>invoices</code> contradicted themselves. We corrected them and ran that round again in both arms.
				</li>
			</ul>

			<h2 id="run-it">Run it yourself</h2>
			<p>
				The tasks, checks and results are in <a href="https://github.com/adhemukhlis/nextcontext/tree/main/evals">evals/</a>. The runner needs the <code>claude</code> CLI and uses your
				own account.
			</p>
			<pre>
				<code>{'bun scripts/eval.ts all tasks 3\nbun scripts/eval.ts all open 3'}</code>
			</pre>
		</article>
	)
}
