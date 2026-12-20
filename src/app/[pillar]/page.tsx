import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/json-ld'
import { getPillar, getPillarDocs } from '@/lib/content'
import { absoluteUrl, pillars, site } from '@/lib/site'

import type { Metadata, Route } from 'next'
import type { ReactNode } from 'react'

export function generateStaticParams(): {
	pillar: string
}[] {
	return pillars.map((pillar) => ({
		pillar: pillar.slug,
	}))
}

export async function generateMetadata({ params }: PageProps<'/[pillar]'>): Promise<Metadata> {
	const pillar = getPillar((await params).pillar)
	if (!pillar) {
		return {}
	}
	const path = `/${pillar.slug}`
	return {
		alternates: {
			canonical: path,
			types: {
				'text/plain': `${path}/llms.txt`,
			},
		},
		description: pillar.summary,
		openGraph: {
			description: pillar.summary,
			title: pillar.title,
			type: 'website',
			url: path,
		},
		title: pillar.title,
	}
}

export default async function PillarPage({ params }: PageProps<'/[pillar]'>): Promise<ReactNode> {
	const pillar = getPillar((await params).pillar)
	if (!pillar) {
		notFound()
	}
	const docs = getPillarDocs(pillar.slug)
	return (
		<article className="doc">
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@type': 'BreadcrumbList',
					itemListElement: [
						{
							'@type': 'ListItem',
							item: absoluteUrl('/'),
							name: site.name,
							position: 1,
						},
						{
							'@type': 'ListItem',
							item: absoluteUrl(`/${pillar.slug}`),
							name: pillar.title,
							position: 2,
						},
					],
				}}
			/>
			<nav
				aria-label="Breadcrumb"
				className="crumbs">
				<Link href="/">{site.name}</Link> / <span>{pillar.title}</span>
			</nav>
			<h1>{pillar.title}</h1>
			<p className="lead">{pillar.summary}</p>
			<p className="meta">
				Context pack for agents: <a href={`/${pillar.slug}/llms.txt`}>/{pillar.slug}/llms.txt</a> (~
				{docs.reduce((sum, doc) => sum + doc.tokens, 0)} tokens)
			</p>
			<h2>Pages</h2>
			<ul className="doc-list">
				{docs.map((doc) => (
					<li key={doc.slug}>
						<Link href={doc.path as Route}>{doc.title}</Link>
						<span>{doc.description}</span>
						<small>
							~{doc.tokens} tokens · <a href={doc.markdownPath}>.md</a>
						</small>
					</li>
				))}
			</ul>
			<h2>Applied to this site</h2>
			<ul>
				{pillar.appliedHere.map((item) => (
					<li key={item}>{item}</li>
				))}
			</ul>
		</article>
	)
}
