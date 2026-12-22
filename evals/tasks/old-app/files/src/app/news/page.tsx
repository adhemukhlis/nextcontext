import { unstable_cache } from 'next/cache'
import Link from 'next/link'
import { listNews } from '@/lib/news'

export const revalidate = 3600

const getNews = unstable_cache(listNews, ['news'], { tags: ['news'] })

export default async function NewsPage() {
	const { edition, news } = await getNews()
	return (
		<main>
			<h1>News</h1>
			<p>Edition {edition}</p>
			<ul>
				{news.map(({ id, title }) => (
					<li key={id}>
						<Link href={`/news/${id}`}>{title}</Link>
					</li>
				))}
			</ul>
		</main>
	)
}
