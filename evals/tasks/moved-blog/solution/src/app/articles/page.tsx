import Link from 'next/link'
import { articles } from '@/lib/articles'

export default function ArticlesPage() {
	return (
		<main>
			<h1>Articles</h1>
			<ul>
				{articles.map(({ slug, title }) => (
					<li key={slug}>
						<Link href={`/articles/${slug}`}>{title}</Link>
					</li>
				))}
			</ul>
		</main>
	)
}
