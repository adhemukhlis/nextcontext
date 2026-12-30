import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'

import { Figure } from '@/components/figure'
import { JsonLd } from '@/components/json-ld'
import { Loading } from '@/components/loading'
import { PageLink } from '@/components/page-link'
import { getModule, getModuleDocs } from '@/lib/content'
import { absoluteUrl, modules, site } from '@/lib/site'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export function generateStaticParams(): {
	module: string
}[] {
	return modules.map((module) => ({
		module: module.slug,
	}))
}

export async function generateMetadata({ params }: PageProps<'/[module]'>): Promise<Metadata> {
	const module = getModule((await params).module)
	if (!module) {
		return {}
	}
	const path = `/${module.slug}`
	return {
		alternates: {
			canonical: path,
			types: {
				'text/plain': `${path}/llms.txt`,
			},
		},
		description: module.summary,
		openGraph: {
			description: module.summary,
			title: module.title,
			type: 'website',
			url: path,
		},
		title: module.title,
	}
}

async function ModuleIndex({ params }: Pick<PageProps<'/[module]'>, 'params'>): Promise<ReactNode> {
	const module = getModule((await params).module)
	if (!module) {
		notFound()
	}
	const docs = getModuleDocs(module.slug)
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
							item: absoluteUrl(`/${module.slug}`),
							name: module.title,
							position: 2,
						},
					],
				}}
			/>
			<nav
				aria-label="Breadcrumb"
				className="crumbs">
				<Link href="/">{site.name}</Link> / <span>{module.title}</span>
			</nav>
			<div className="with-figure">
				<div>
					<h1>{module.title}</h1>
					<p className="lead">{module.summary}</p>
					<p className="meta">
						Context pack for agents: <a href={`/${module.slug}/llms.txt`}>/{module.slug}/llms.txt</a> (~
						{docs.reduce((sum, doc) => sum + doc.tokens, 0)} tokens)
					</p>
				</div>
				<Figure
					name={module.slug}
					size={160}
				/>
			</div>
			<h2>Pages</h2>
			<ul className="doc-list">
				{docs.map((doc) => (
					<li key={doc.slug}>
						<PageLink path={doc.path}>{doc.title}</PageLink>
						<span>{doc.description}</span>
						<small>
							~{doc.tokens} tokens · <a href={doc.markdownPath}>.md</a>
						</small>
					</li>
				))}
			</ul>
			{module.appliedHere.length > 0 && (
				<>
					<h2>Applied to this site</h2>
					<ul>
						{module.appliedHere.map((item) => (
							<li key={item}>{item}</li>
						))}
					</ul>
				</>
			)}
		</article>
	)
}

/** `params` is read under `<Suspense>`, so that every link to this route shares one prefetched App Shell. */
export default function ModulePage({ params }: PageProps<'/[module]'>): ReactNode {
	return (
		<Suspense fallback={<Loading />}>
			<ModuleIndex params={params} />
		</Suspense>
	)
}
