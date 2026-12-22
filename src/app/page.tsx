import Link from 'next/link'

import { JsonLd } from '@/components/json-ld'
import { getDocs, getModuleDocs, pageCounts } from '@/lib/content'
import { absoluteUrl, modules, site } from '@/lib/site'

import type { Route } from 'next'
import type { ReactNode } from 'react'

export default function HomePage(): ReactNode {
	const docs = getDocs()
	const total = docs.reduce((sum, doc) => sum + doc.tokens, 0)
	return (
		<>
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'WebSite',
					description: site.description,
					name: site.name,
					url: absoluteUrl('/'),
				}}
			/>
			<section className="hero">
				<h1>{site.tagline}</h1>
				<p className="lead">
					Short, normative rules for Next.js {site.nextVersion} App Router with Cache Components. Each page is a few hundred tokens and cites its official source. Guides put the rules
					together into working features. Everything is available as Markdown.
				</p>
				<p className="meta">
					{pageCounts()} · ~{total} tokens in total · start an agent at <a href="/llms.txt">/llms.txt</a>
				</p>
			</section>
			<div className="modules">
				{modules.map((module) => (
					<section
						className="card"
						key={module.slug}>
						<h2>
							<Link href={`/${module.slug}` as Route}>{module.title}</Link>
						</h2>
						<p>{module.summary}</p>
						<ul>
							{getModuleDocs(module.slug).map((doc) => (
								<li key={doc.slug}>
									<Link href={doc.path as Route}>{doc.title}</Link>
								</li>
							))}
						</ul>
					</section>
				))}
			</div>
		</>
	)
}
