import Link from 'next/link'
import { notFound } from 'next/navigation'

import { JsonLd } from '@/components/json-ld'
import { getDoc, getDocs, getPillar, getSiblings } from '@/lib/content'
import { Markdown } from '@/lib/markdown'
import { absoluteUrl, site } from '@/lib/site'

import type { Metadata, Route } from 'next'
import type { ReactNode } from 'react'

export function generateStaticParams(): {
	pillar: string
	slug: string
}[] {
	return getDocs().map((doc) => ({
		pillar: doc.pillar,
		slug: doc.slug,
	}))
}

export async function generateMetadata({ params }: PageProps<'/[pillar]/[slug]'>): Promise<Metadata> {
	const { pillar, slug } = await params
	const doc = getDoc(pillar, slug)
	if (!doc) {
		return {}
	}
	return {
		alternates: {
			canonical: doc.path,
			types: {
				'text/markdown': doc.markdownPath,
			},
		},
		description: doc.description,
		openGraph: {
			description: doc.description,
			modifiedTime: site.contentUpdated,
			title: doc.title,
			type: 'article',
			url: doc.path,
		},
		title: doc.title,
	}
}

export default async function DocPage({ params }: PageProps<'/[pillar]/[slug]'>): Promise<ReactNode> {
	const { pillar: pillarSlug, slug } = await params
	const doc = getDoc(pillarSlug, slug)
	const pillar = getPillar(pillarSlug)
	if (!doc || !pillar) {
		notFound()
	}
	const { previous, next } = getSiblings(doc)
	return (
		<article className="doc">
			<JsonLd
				data={{
					'@context': 'https://schema.org',
					'@graph': [
						{
							'@type': 'TechArticle',
							dateModified: site.contentUpdated,
							description: doc.description,
							headline: doc.title,
							inLanguage: 'en',
							isPartOf: {
								'@type': 'WebSite',
								name: site.name,
								url: absoluteUrl('/'),
							},
							proficiencyLevel: 'Expert',
							url: absoluteUrl(doc.path),
						},
						{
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
								{
									'@type': 'ListItem',
									item: absoluteUrl(doc.path),
									name: doc.title,
									position: 3,
								},
							],
						},
					],
				}}
			/>
			<nav
				aria-label="Breadcrumb"
				className="crumbs">
				<Link href="/">{site.name}</Link> / <Link href={`/${pillar.slug}` as Route}>{pillar.title}</Link>
			</nav>
			<h1>{doc.title}</h1>
			<p className="lead">{doc.description}</p>
			<p className="meta">
				~{doc.tokens} tokens · <a href={doc.markdownPath}>View as Markdown</a> · updated <time dateTime={site.contentUpdated}>{site.contentUpdated}</time>
			</p>
			<Markdown source={doc.body} />
			<nav
				aria-label="Pagination"
				className="pager">
				{previous ? <Link href={previous.path as Route}>← {previous.title}</Link> : <span />}
				{next ? <Link href={next.path as Route}>{next.title} →</Link> : <span />}
			</nav>
		</article>
	)
}
