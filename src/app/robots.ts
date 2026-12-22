import { absoluteUrl } from '@/lib/site'

import type { MetadataRoute } from 'next'

/** AI crawlers and fetchers, allowed by name so the policy is explicit. A named group replaces the `*` group. */
const aiAgents = [
	'GPTBot',
	'OAI-SearchBot',
	'ChatGPT-User',
	'ClaudeBot',
	'Claude-SearchBot',
	'Claude-User',
	'PerplexityBot',
	'Perplexity-User',
	'Google-Extended',
	'Applebot-Extended',
	'Amazonbot',
	'meta-externalagent',
	'CCBot',
]

export default function robots(): MetadataRoute.Robots {
	return {
		rules: [
			'*',
			aiAgents,
		].map((userAgent) => ({
			allow: '/',
			disallow: '/md/',
			userAgent,
		})),
		sitemap: absoluteUrl('/sitemap.xml'),
	}
}
