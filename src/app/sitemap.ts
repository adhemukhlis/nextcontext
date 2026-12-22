import { getDocs } from '@/lib/content'
import { absoluteUrl, modules, site } from '@/lib/site'

import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
	const lastModified = site.contentUpdated
	return [
		{
			lastModified,
			priority: 1,
			url: absoluteUrl('/'),
		},
		{
			lastModified,
			priority: 0.5,
			url: absoluteUrl('/evals'),
		},
		...modules.map((module) => ({
			lastModified,
			priority: 0.8,
			url: absoluteUrl(`/${module.slug}`),
		})),
		...getDocs().map((doc) => ({
			lastModified: doc.updated,
			priority: 0.6,
			url: absoluteUrl(doc.path),
		})),
	]
}
