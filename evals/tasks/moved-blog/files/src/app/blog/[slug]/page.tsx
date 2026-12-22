import { notFound } from 'next/navigation'
import { articles } from '@/lib/articles'

export function generateStaticParams() {
	return articles.map(({ slug }) => ({ slug }))
}

export default async function ArticlePage({ params }: PageProps<'/blog/[slug]'>) {
	const { slug } = await params
	const article = articles.find((item) => item.slug === slug)
	if (!article) notFound()
	return (
		<main>
			<h1>{article.title}</h1>
			<p>{article.body}</p>
		</main>
	)
}
