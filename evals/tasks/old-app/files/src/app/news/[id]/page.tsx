import { unstable_cache } from 'next/cache'
import { notFound } from 'next/navigation'
import { listNews } from '@/lib/news'

export const dynamicParams = false

const getNews = unstable_cache(listNews, ['news'], { tags: ['news'] })

export async function generateStaticParams() {
	const { news } = await getNews()
	return news.map(({ id }) => ({ id }))
}

export default async function NewsItemPage({ params }: { params: { id: string } }) {
	const { news } = await getNews()
	const item = news.find(({ id }) => id === params.id)
	if (!item) notFound()
	return <h1>{item.title}</h1>
}
