import { ImageResponse } from 'next/og'
import { notFound } from 'next/navigation'
import { articles } from '@/lib/articles'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

export function generateStaticParams() {
	return articles.map(({ slug }) => ({ slug }))
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
	const { slug } = await params
	const article = articles.find((item) => item.slug === slug)
	if (!article) notFound()
	return new ImageResponse(<div style={{ display: 'flex', width: '100%', height: '100%', fontSize: 80, background: 'white' }}>{article.title}</div>, size)
}
