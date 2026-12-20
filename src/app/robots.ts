import { absoluteUrl } from '@/lib/site'

import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
	return {
		rules: {
			allow: '/',
			disallow: '/md/',
			userAgent: '*',
		},
		sitemap: absoluteUrl('/sitemap.xml'),
	}
}
