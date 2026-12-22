import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { articles } from '@/lib/articles'

export function generateStaticParams() {
	return articles.map(({ slug }) => ({ slug }))
}

async function getArticle(params: PageProps<'/articles/[slug]'>['params']) {
	const { slug } = await params
	return articles.find((item) => item.slug === slug)
}

export async function generateMetadata({ params }: PageProps<'/articles/[slug]'>): Promise<Metadata> {
	const article = await getArticle(params)
	if (!article) return {}
	const url = `/articles/${article.slug}`
	return { title: article.title, alternates: { canonical: url }, openGraph: { title: article.title, type: 'article', url } }
}

export default async function ArticlePage({ params }: PageProps<'/articles/[slug]'>) {
	const article = await getArticle(params)
	if (!article) notFound()
	return (
		<main>
			<h1>{article.title}</h1>
			<p>{article.body}</p>
		</main>
	)
}
