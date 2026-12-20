import Link from 'next/link'

import { JsonLd } from '@/components/json-ld'
import { getDocs, getPillarDocs } from '@/lib/content'
import { absoluteUrl, pillars, site } from '@/lib/site'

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
					Short, normative rules for Next.js {site.nextVersion} App Router with Cache Components. Each page is a few hundred tokens, cites its official source, and is available as
					Markdown.
				</p>
				<p className="meta">
					{docs.length} pages · ~{total} tokens in total · start an agent at <a href="/llms.txt">/llms.txt</a>
				</p>
			</section>
			<div className="pillars">
				{pillars.map((pillar) => (
					<section
						className="card"
						key={pillar.slug}>
						<h2>
							<Link href={`/${pillar.slug}` as Route}>{pillar.title}</Link>
						</h2>
						<p>{pillar.summary}</p>
						<ul>
							{getPillarDocs(pillar.slug).map((doc) => (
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
