import { Cascadia_Code, DM_Mono } from 'next/font/google'
import Link from 'next/link'

import { modules, site } from '@/lib/site'
import '@/styles/global.css'

import type { Metadata, Route, Viewport } from 'next'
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
			color: '#fafafa',
			media: '(prefers-color-scheme: light)',
		},
		{
			color: '#111111',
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
					<nav aria-label="Modules">
						{modules.map((module) => (
							<Link
								href={`/${module.slug}` as Route}
								key={module.slug}>
								{module.title}
							</Link>
						))}
					</nav>
				</header>
				<main id="main">{children}</main>
				<footer className="site-footer">
					<p>
						{site.disclaimer} Targets Next.js {site.nextVersion}. Content updated <time dateTime={site.contentUpdated}>{site.contentUpdated}</time>.
					</p>
					<p>
						For agents: <a href="/llms.txt">llms.txt</a> · <a href="/llms-full.txt">llms-full.txt</a> · <a href="/index.json">index.json</a> · any page as <code>.md</code> ·{' '}
						<Link href="/evals">Does it help?</Link>
					</p>
				</footer>
			</body>
		</html>
	)
}
