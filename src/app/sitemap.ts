import { getDocs } from '@/lib/content'
import { absoluteUrl, pillars, site } from '@/lib/site'

import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
	const lastModified = site.contentUpdated
	return [
		{
			lastModified,
			priority: 1,
			url: absoluteUrl('/'),
		},
		...pillars.map((pillar) => ({
			lastModified,
			priority: 0.8,
			url: absoluteUrl(`/${pillar.slug}`),
		})),
		...getDocs().map((doc) => ({
			lastModified: doc.updated,
			priority: 0.6,
			url: absoluteUrl(doc.path),
		})),
	]
}
