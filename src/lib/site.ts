export type Module = {
	slug: string
	title: string
	summary: string
	appliedHere: readonly string[]
}

// Public origin, baked in at build time. Vercel builds default to the production domain.
const productionUrl = 'https://nextcontext.vercel.app'
const siteUrl = (process.env.SITE_URL || (process.env.VERCEL ? productionUrl : 'http://localhost:3000')).replace(/\/+$/, '')

export const site = {
	contentUpdated: '2026-12-22',
	description: 'Unofficial, opinionated Next.js 16 for AI coding agents and developers: one modern way per decision, no legacy patterns, as lean Markdown and llms.txt.',
	disclaimer: 'Unofficial. Not affiliated with Vercel or the Next.js team.',
	name: 'nextcontext',
	nextVersion: '16.5',
	tagline: 'One modern way to build with Next.js 16',
	url: siteUrl,
} as const

// In learning-path order (docs/syllabus.md). A module is listed once it has a page.
export const modules: readonly Module[] = [
	{
		appliedHere: [
			'Bun, strict TypeScript, Biome and typedRoutes',
			'Three runtime dependencies: next, react and react-dom',
		],
		slug: 'foundations',
		summary: 'Project setup and structure, the rendering model, environment variables and dependencies.',
		title: 'Foundations',
	},
	{
		appliedHere: [
			'Framework file conventions, no custom server',
			'Unknown URLs return a real 404 through rewrites in next.config.ts',
		],
		slug: 'routing',
		summary: 'File conventions, dynamic and parallel routes, and internationalization.',
		title: 'Routing',
	},
	{
		appliedHere: [
			'Plain next/link navigation, no client-side router code',
			'Moved URLs answer with a 308 from redirects in next.config.ts',
		],
		slug: 'navigation',
		summary: 'Links and prefetching, instant navigation, hooks, redirects and view transitions.',
		title: 'Navigation',
	},
	{
		appliedHere: [
			'Server Components only: no client component of its own',
		],
		slug: 'components',
		summary: "Where 'use client' goes and what crosses the boundary.",
		title: 'Server and Client Components',
	},
	{
		appliedHere: [
			'Content read once at build from Markdown files',
			'No data fetched in the browser',
		],
		slug: 'data',
		summary: 'Fetching in Server Components, streaming with Suspense and reading the request.',
		title: 'Data Fetching',
	},
	{
		appliedHere: [
			'Cache Components on, every route prerendered',
			'Partial Prefetching on: links to the same route share one App Shell',
		],
		slug: 'caching',
		summary: "'use cache', lifetimes and tags; the static shell, static pages and a CDN in front.",
		title: 'Caching',
	},
	{
		appliedHere: [
			'The site is read-only, so it exposes no Server Actions',
		],
		slug: 'mutations',
		summary: 'Server Actions and forms, revalidation after writes, and work after the response.',
		title: 'Mutations',
	},
	{
		appliedHere: [
			'Pages are prerendered, so a content error fails the build instead of a request',
		],
		slug: 'errors',
		summary: 'Expected errors as values, error boundaries for bugs, and missing data.',
		title: 'Errors',
	},
	{
		appliedHere: [
			'Static CSP, HSTS, nosniff and frame-ancestors on every response',
		],
		slug: 'security',
		summary: 'Data Access Layer; Content Security Policy and security headers.',
		title: 'Security',
	},
	{
		appliedHere: [
			'Markdown, llms.txt and index.json served by prerendered Route Handlers',
			'Markdown negotiation and redirects in next.config.ts; no proxy.ts',
		],
		slug: 'endpoints',
		summary: 'Route Handlers for HTTP endpoints; Proxy for per-request logic.',
		title: 'Server Endpoints',
	},
	{
		appliedHere: [
			'Canonical URL, Open Graph and JSON-LD on every page',
			'sitemap.xml, robots.txt and an Open Graph image per page',
			'llms.txt indexes, a .md URL per page and Accept: text/markdown negotiation',
		],
		slug: 'discoverable',
		summary: 'Metadata and SEO; sitemap, robots and OG images; llms.txt and Markdown endpoints.',
		title: 'Discoverable',
	},
	{
		appliedHere: [
			'System font stack: zero font bytes',
			'Plain CSS, no third-party scripts',
		],
		slug: 'assets',
		summary: 'Images, fonts and third-party scripts.',
		title: 'Assets and UI',
	},
	{
		appliedHere: [
			'Standalone output and a non-root Docker image',
			'Lint, content checks, typecheck and build run on every pull request',
		],
		slug: 'operate',
		summary: 'Self-hosting with Docker; the production checklist.',
		title: 'Build, Deploy and Operate',
	},
]

export function absoluteUrl(path: string): string {
	return `${site.url}${path === '/' ? '' : path}`
}
