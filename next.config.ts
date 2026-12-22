import { readdirSync } from 'node:fs'
import { join } from 'node:path'

import { pillars } from './src/lib/site'

import type { NextConfig } from 'next'

const isDev = process.env.NODE_ENV === 'development'

// Known slugs, read from content/ so unknown URLs can be rewritten to a real 404.
const slugsByPillar = Object.fromEntries(
	pillars.map((pillar) => [
		pillar.slug,
		readdirSync(join(process.cwd(), 'content', pillar.slug))
			.filter((file) => file.endsWith('.md'))
			.map((file) => file.slice(0, -3)),
	]),
)
const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const oneOf = (values: string[]): string => values.map(escape).join('|')
const segment = '[a-z0-9-]+'
// Generated metadata images live under pillar and page segments; the 404 rules must let them through.
const segmentFiles = [
	'llms.txt',
	'opengraph-image',
]
// Top-level paths that are not pillars but must not be rewritten to the 404 route.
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

// Paths that serve HTML or Markdown depending on `Accept`. Caches must key on `Accept` for these.
const negotiated = [
	'/',
	`/:pillar(${oneOf(Object.keys(slugsByPillar))})`,
	...Object.entries(slugsByPillar).map(([pillar, slugs]) => `/${pillar}/:slug(${oneOf(slugs)})`),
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

const nextConfig: NextConfig = {
	cacheComponents: true,
	partialPrefetching: true,
	compiler: {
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
						value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
					},
					{
						key: 'Cross-Origin-Opener-Policy',
						value: 'same-origin',
					},
				],
				source: '/:path*',
			},
			...negotiated.map((source) => ({
				headers: [
					{
						key: 'Vary',
						value: 'Accept',
					},
				],
				source,
			})),
			// Let agents that only read HTTP headers find the Markdown version of an HTML page.
			...Object.entries(slugsByPillar).map(([pillar, slugs]) => ({
				headers: [
					{
						key: 'Link',
						value: `</${pillar}/:slug.md>; rel="alternate"; type="text/markdown"`,
					},
				],
				missing: acceptsMarkdown,
				source: `/${pillar}/:slug(${oneOf(slugs)})`,
			})),
			{
				headers: [
					{
						key: 'Link',
						value: '</llms.txt>; rel="alternate"; type="text/plain"',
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
	async rewrites() {
		return {
			afterFiles: [
				// Unknown pillar or slug: rewrite to the not-found route so the status is a real 404
				// (Cache Components has no `dynamicParams = false`).
				{
					destination: '/_not-found',
					source: `/:pillar((?!(?:${oneOf([
						...Object.keys(slugsByPillar),
						...reserved,
					])})(?:/|$))[^/]+)/:rest*`,
				},
				...Object.entries(slugsByPillar).map(([pillar, slugs]) => ({
					destination: '/_not-found',
					source: `/${pillar}/:slug((?!(?:${oneOf([
						...slugs,
						...segmentFiles,
					])})(?:/|$))[^/]+)/:rest*`,
				})),
				...Object.entries(slugsByPillar).map(([pillar, slugs]) => ({
					destination: '/_not-found',
					source: `/${pillar}/:slug(${oneOf(slugs)})/:rest((?!opengraph-image$).+)`,
				})),
			],
			beforeFiles: [
				{
					destination: '/md/:pillar/:slug',
					source: `/:pillar(${segment})/:slug(${segment})\\.md`,
				},
				{
					destination: '/md/:pillar/:slug',
					has: acceptsMarkdown,
					source: `/:pillar(${segment})/:slug(${segment})`,
				},
				{
					destination: '/:pillar/llms.txt',
					has: acceptsMarkdown,
					source: `/:pillar(${oneOf(Object.keys(slugsByPillar))})`,
				},
				{
					destination: '/llms.txt',
					has: acceptsMarkdown,
					source: '/',
				},
			],
			fallback: [],
		}
	},
}

export default nextConfig
