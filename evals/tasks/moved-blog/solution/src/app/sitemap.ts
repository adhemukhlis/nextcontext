import type { MetadataRoute } from 'next'
import { articles } from '@/lib/articles'

export default function sitemap(): MetadataRoute.Sitemap {
	return [
		{ url: 'https://shop.example' },
		{ url: 'https://shop.example/articles' },
		...articles.map(({ slug, updated }) => ({ url: `https://shop.example/articles/${slug}`, lastModified: updated })),
	]
}
