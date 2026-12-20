export type Pillar = {
	slug: string
	title: string
	summary: string
	appliedHere: readonly string[]
}

// Public origin, baked in at build time. Vercel builds default to the production domain.
const productionUrl = 'https://nextcontext.vercel.app'
const siteUrl = (process.env.SITE_URL || (process.env.VERCEL ? productionUrl : 'http://localhost:3000')).replace(/\/+$/, '')

export const site = {
	contentUpdated: '2026-12-20',
	description: 'Unofficial, distilled Next.js 16 reference for developers and AI coding agents: short normative rules, minimal snippets, Markdown endpoints and llms.txt.',
	disclaimer: 'Unofficial. Not affiliated with Vercel or the Next.js team.',
	name: 'nextref',
	nextVersion: '16.5',
	tagline: 'Distilled Next.js 16 reference for humans and agents',
	url: siteUrl,
} as const

export const pillars: readonly Pillar[] = [
	{
		appliedHere: [
			'Canonical URL, Open Graph and JSON-LD on every page',
			'sitemap.xml, robots.txt and an Open Graph image',
			'llms.txt indexes, a .md URL per page and Accept: text/markdown negotiation',
		],
		slug: 'discoverable',
		summary: 'Metadata and SEO; sitemap, robots and OG images; llms.txt and Markdown endpoints.',
		title: 'Discoverable',
	},
	{
		appliedHere: [
			'Server Components only: no client component of its own',
			'Content read once at build from Markdown files',
		],
		slug: 'best-practice',
		summary: 'Server/Client boundary; data fetching; caching with Cache Components.',
		title: 'Best Practice',
	},
	{
		appliedHere: [
			'Framework file conventions and Route Handlers over custom servers',
			'Routing logic (Markdown negotiation, 404s) in next.config.ts; no proxy.ts',
		],
		slug: 'first-class-citizen',
		summary: 'File conventions; Server Actions; Route Handlers and Proxy.',
		title: 'First Class Citizen',
	},
	{
		appliedHere: [
			'Static CSP, HSTS, nosniff and frame-ancestors on every response',
			'Real 404 status for unknown URLs',
			'Standalone output and a non-root Docker image',
		],
		slug: 'hardening',
		summary: 'Data Access Layer; CSP and security headers; self-hosting and Docker.',
		title: 'Hardening',
	},
	{
		appliedHere: [
			'Every route prerendered into the static shell',
			'System font stack: zero font bytes',
			'No client-side code of its own',
		],
		slug: 'optimization',
		summary: 'Static shell and PPR; images, fonts and scripts; production checklist.',
		title: 'Optimization',
	},
]

export function absoluteUrl(path: string): string {
	return `${site.url}${path === '/' ? '' : path}`
}
