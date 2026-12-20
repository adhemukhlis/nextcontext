import { site } from '@/lib/site'

import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
	return {
		background_color: '#fafafa',
		description: site.description,
		display: 'browser',
		lang: 'en',
		name: site.name,
		short_name: site.name,
		start_url: '/',
		theme_color: '#111111',
	}
}
