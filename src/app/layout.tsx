import { Cascadia_Code, DM_Mono } from 'next/font/google'
import Link from 'next/link'

import { PageLink } from '@/components/page-link'
import { SearchForm } from '@/components/search-form'
import { searchPath } from '@/lib/search'
import { absoluteUrl, modules, site } from '@/lib/site'
import '@/styles/global.css'

import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

// Self-hosted at build. DM Mono has no bold; 500 is its heaviest weight.
const dmMono = DM_Mono({
	fallback: [
		'ui-monospace',
		'monospace',
	],
	subsets: [
		'latin',
	],
	variable: '--font-dm-mono',
	weight: [
		'400',
		'500',
	],
})

// Code only. A variable font, so one file covers every weight; it brings the code ligatures DM Mono lacks.
const cascadiaCode = Cascadia_Code({
	fallback: [
		'ui-monospace',
		'monospace',
	],
	subsets: [
		'latin',
	],
	variable: '--font-cascadia-code',
})

export const metadata: Metadata = {
	alternates: {
		canonical: '/',
		types: {
			'text/plain': '/llms.txt',
		},
	},
	applicationName: site.name,
	description: site.description,
	metadataBase: new URL(site.url),
	openGraph: {
		description: site.description,
		locale: 'en_US',
		siteName: site.name,
		title: site.name,
		type: 'website',
		url: '/',
	},
	// Tells an agent that reads HTML where to search: https://developers.cloudflare.com/ai-search/how-to/search-for-agents/
	other: {
		'agent:endpoint': absoluteUrl(`${searchPath}?q={query}`),
		'agent:instructions':
			'Use this search API to find relevant pages across this site with keywords or a question, instead of crawling individual pages. Results are returned in Markdown.',
		'agent:method': 'GET',
	},
	robots: {
		follow: true,
		index: true,
	},
	title: {
		default: `${site.name}: ${site.tagline}`,
		template: `%s · ${site.name}`,
	},
	twitter: {
		card: 'summary_large_image',
	},
}

export const viewport: Viewport = {
	colorScheme: 'light dark',
	themeColor: [
		{
			color: 'oklch(100% 0 0)',
			media: '(prefers-color-scheme: light)',
		},
		{
			color: 'oklch(17.8% 0 0)',
			media: '(prefers-color-scheme: dark)',
		},
	],
}

export default function RootLayout({ children }: { children: ReactNode }): ReactNode {
	return (
		<html
			className={`${dmMono.variable} ${cascadiaCode.variable}`}
			lang="en">
			<body>
				<a
					className="skip"
					href="#main">
					Skip to content
				</a>
				<header className="site-header">
					<Link
						className="brand"
						href="/">
						{site.name}
					</Link>
					<SearchForm />
					<a
						className="repo"
						href={site.repository}>
						<svg viewBox="0 0 16 16">
							<title>GitHub repository</title>
							<path d="M8 0a8 8 0 0 0-2.5 15.6q.5.1.5-.4v-1.5c-2 .4-2.5-.5-2.7-.9q-.3-.9-.8-1.2c-.3-.1-.7-.5 0-.5q.7 0 1.2.8c.7 1.2 1.9.9 2.4.7q0-.7.5-1.1c-1.8-.2-3.7-.9-3.7-3.9q0-1.3.8-2.2-.3-.9.1-2.1.7-.2 2.2.8a7.5 7.5 0 0 1 4 0q1.5-1 2.2-.8.4 1.2.1 2.1.8.9.8 2.2c0 3-1.9 3.7-3.7 3.9q.6.5.6 1.5v2.2q0 .5.5.4A8 8 0 0 0 8 0" />
						</svg>
					</a>
					<nav aria-label="Modules">
						{modules.map((module) => (
							<PageLink
								key={module.slug}
								path={`/${module.slug}`}>
								{module.title}
							</PageLink>
						))}
					</nav>
				</header>
				<main id="main">{children}</main>
				<footer className="site-footer">
					<p>
						{site.disclaimer} Targets Next.js {site.nextVersion}. Content updated <time dateTime={site.contentUpdated}>{site.contentUpdated}</time>.
					</p>
					<p>
						For agents: <a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a> · <a href="/index.json">index.json</a> · <code>/mcp</code> · any page as{' '}
						<code>.md</code> · <Link href="/evals">Does it help?</Link>
					</p>
				</footer>
			</body>
		</html>
	)
}
