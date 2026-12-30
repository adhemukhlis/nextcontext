import { Figure } from '@/components/figure'
import { JsonLd } from '@/components/json-ld'
import { PageLink } from '@/components/page-link'
import { getDocs, getModuleDocs, pageCounts } from '@/lib/content'
import { absoluteUrl, modules, site } from '@/lib/site'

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
			<section className="hero with-figure">
				<div>
					<h1>{site.tagline}</h1>
					<p className="lead">
						Short, normative rules for Next.js {site.nextVersion} App Router with Cache Components. Each page is a few hundred tokens and cites its official source. Guides put the rules
						together into working features. Everything is available as Markdown.
					</p>
					<p className="meta">
						{pageCounts()} · ~{total} tokens in total · start an agent at <a href="/llms.txt">/llms.txt</a>
					</p>
				</div>
				<Figure
					name="hero"
					size={320}
				/>
			</section>
			<div className="modules">
				{modules.map((module) => (
					<section
						className="card"
						key={module.slug}>
						<Figure
							lazy={true}
							name={module.slug}
							size={160}
						/>
						<h2>
							<PageLink path={`/${module.slug}`}>{module.title}</PageLink>
						</h2>
						<p>{module.summary}</p>
						<ul>
							{getModuleDocs(module.slug).map((doc) => (
								<li key={doc.slug}>
									<PageLink path={doc.path}>{doc.title}</PageLink>
								</li>
							))}
						</ul>
					</section>
				))}
			</div>
		</>
	)
}
