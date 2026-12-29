import { readdirSync } from 'node:fs'
import { join } from 'node:path'

import { legacyModules, legacyPages } from './src/lib/legacy-urls'
import { setupFiles } from './src/lib/setup-files'
import { modules, site } from './src/lib/site'

import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'

// Known slugs, read from content/ so unknown URLs can be rewritten to a real 404.
const slugsByModule = Object.fromEntries(
	modules.map((module) => [
		module.slug,
		readdirSync(join(process.cwd(), 'content', module.slug))
			.filter((file) => file.endsWith('.md'))
			.map((file) => file.slice(0, -3)),
	]),
)
function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function oneOf(values: string[]): string {
	return values.map(escapeRegExp).join('|')
}
const segment = '[a-z0-9-]+'
// Generated metadata images live under module and page segments; the 404 rules must let them through.
const segmentFiles = [
	'llms.txt',
	'opengraph-image',
]
// Top-level paths that are not modules but must not be rewritten to the 404 route.
const reserved = [
	'md',
	'_next',
	'_not-found',
]
const acceptsMarkdown = [
	{
		key: 'accept',
		type: 'header' as const,
		value: '(.*)text/markdown(.*)',
	},
]

const contentSecurityPolicy = [
	"default-src 'self'",
	// Next.js inlines its bootstrap scripts; a nonce would make every page dynamic.
	`script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
	"style-src 'self' 'unsafe-inline'",
	"img-src 'self' data:",
	"font-src 'self'",
	"connect-src 'self'",
	"object-src 'none'",
	"base-uri 'self'",
	"form-action 'self'",
	"frame-ancestors 'none'",
	...(isDev
		? []
		: [
				'upgrade-insecure-requests',
			]),
].join('; ')

// A redirect to a missing page would turn an old link into a 404; fail the build instead.
for (const [from, to] of Object.entries(legacyPages)) {
	const [moduleSlug, slug] = to.split('/')
	if (!slugsByModule[moduleSlug]?.includes(slug)) {
		throw new Error(`Legacy URL /${from} redirects to /${to}, which has no page in content/`)
	}
}

// Without a domain, every canonical URL would point to localhost; fail the build instead.
if (process.env.VERCEL && !process.env.SITE_URL && !process.env.VERCEL_PROJECT_PRODUCTION_URL) {
	throw new Error('No public origin: turn on system environment variables in the Vercel project, or set SITE_URL')
}

const nextConfig: NextConfig = {
	// AGENTS.md is written by hand. Without these two, `next dev` adds its own instructions for agents to it.
	agentRules: false,
	experimental: {
		agentUpgrade: false,
	},
	cacheComponents: true,
	partialPrefetching: true,
	compiler: {
		// Bake the origin into routes that run per request too; the runtime environment does not have SITE_URL.
		defineServer: {
			'process.env.SITE_URL': site.url,
		},
		...(process.env.NODE_ENV === 'production'
			? {
					removeConsole: {
						exclude: [
							'error',
							'warn',
							'info',
						],
					},
				}
			: {}),
	},
	output: 'standalone',
	// Content is read at build; include it so on-demand 404 handling never misses it.
	outputFileTracingIncludes: {
		'/**': [
			'./content/**/*.md',
			'./src/assets/*',
		],
	},
	pageExtensions: [
		'ts',
		'tsx',
	],
	poweredByHeader: false,
	productionBrowserSourceMaps: false,
	reactStrictMode: true,
	trailingSlash: false,
	typedRoutes: true,
	async headers() {
		return [
			{
				headers: [
					{
						key: 'Content-Security-Policy',
						value: contentSecurityPolicy,
					},
					{
						key: 'Strict-Transport-Security',
						value: 'max-age=63072000; includeSubDomains; preload',
					},
					{
						key: 'X-Content-Type-Options',
						value: 'nosniff',
					},
					{
						key: 'X-Frame-Options',
						value: 'DENY',
					},
					{
						key: 'Referrer-Policy',
						value: 'strict-origin-when-cross-origin',
					},
					{
						key: 'Permissions-Policy',
						value: 'camera=(), microphone=(), geolocation=()',
					},
					{
						key: 'Cross-Origin-Opener-Policy',
						value: 'same-origin',
					},
				],
				source: '/:path*',
			},
			// Let agents that only read HTTP headers find the Markdown version of an HTML page and the index.
			...Object.entries(slugsByModule).map(([module, slugs]) => ({
				headers: [
					{
						key: 'Link',
						value: `</${module}/:slug.md>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"`,
					},
				],
				missing: acceptsMarkdown,
				source: `/${module}/:slug(${oneOf(slugs)})`,
			})),
			{
				headers: [
					{
						key: 'Link',
						value:
							'</llms.txt>; rel="alternate describedby"; type="text/plain", </.well-known/ai-catalog.json>; rel="ai-catalog"; type="application/ai-catalog+json", </.well-known/api-catalog>; rel="api-catalog"; type="application/linkset+json"',
					},
				],
				missing: acceptsMarkdown,
				source: '/',
			},
			{
				headers: [
					{
						key: 'X-Robots-Tag',
						value: 'noindex',
					},
				],
				source: '/md/:path*',
			},
		]
	},
	// Permanent (308) redirects from the pillar URLs used before the move to modules.
	async redirects() {
		return [
			...Object.entries(legacyPages).flatMap(([from, to]) => [
				{
					destination: `/${to}`,
					permanent: true,
					source: `/${from}`,
				},
				{
					destination: `/${to}.md`,
					permanent: true,
					source: `/${from}.md`,
				},
			]),
			...legacyModules.flatMap((slug) => [
				{
					destination: '/',
					permanent: true,
					source: `/${slug}`,
				},
				{
					destination: '/llms.txt',
					permanent: true,
					source: `/${slug}/llms.txt`,
				},
			]),
		]
	},
	async rewrites() {
		return {
			afterFiles: [
				// Unknown module or slug: rewrite to the not-found route so the status is a real 404
				// (Cache Components has no `dynamicParams = false`).
				{
					destination: '/_not-found',
					source: `/:module((?!(?:${oneOf([
						...Object.keys(slugsByModule),
						...reserved,
					])})(?:/|$))[^/]+)/:rest*`,
				},
				...Object.entries(slugsByModule).map(([module, slugs]) => ({
					destination: '/_not-found',
					source: `/${module}/:slug((?!(?:${oneOf([
						...slugs,
						...segmentFiles,
					])})(?:/|$))[^/]+)/:rest*`,
				})),
				...Object.entries(slugsByModule).map(([module, slugs]) => ({
					destination: '/_not-found',
					source: `/${module}/:slug(${oneOf(slugs)})/:rest((?!opengraph-image$).+)`,
				})),
			],
			beforeFiles: [
				// Raw config files, before the Markdown rules: they answer the same to every `Accept`.
				{
					destination: '/md/files/:file',
					source: `/assets/:file(${oneOf(Object.keys(setupFiles))})`,
				},
				// ARD clients look for the AI Catalog under this name too: https://agenticresourcediscovery.org/spec/
				{
					destination: '/.well-known/ai-catalog.json',
					source: '/.well-known/ard.json',
				},
				{
					destination: '/md/:module/:slug',
					source: `/:module(${segment})/:slug(${segment})\\.md`,
				},
				{
					destination: '/md/:module/:slug',
					has: acceptsMarkdown,
					source: `/:module(${segment})/:slug(${segment})`,
				},
				{
					destination: '/md/:module',
					has: acceptsMarkdown,
					source: `/:module(${oneOf(Object.keys(slugsByModule))})`,
				},
				{
					destination: '/.well-known/search',
					has: acceptsMarkdown,
					source: '/search',
				},
				{
					destination: '/md',
					has: acceptsMarkdown,
					source: '/',
				},
			],
			fallback: [],
		}
	},
}

export default nextConfig
