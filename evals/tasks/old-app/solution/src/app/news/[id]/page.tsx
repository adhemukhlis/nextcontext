import { notFound } from 'next/navigation'
import { getNews } from '@/lib/cached-news'

export async function generateStaticParams() {
	const { news } = await getNews()
	return news.map(({ id }) => ({ id }))
}

export default async function NewsItemPage({ params }: PageProps<'/news/[id]'>) {
	const { id } = await params
	const { news } = await getNews()
	const item = news.find((entry) => entry.id === id)
	if (!item) notFound()
	return <h1>{item.title}</h1>
}
