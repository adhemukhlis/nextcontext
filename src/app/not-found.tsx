import Link from 'next/link'

import type { Metadata } from 'next'
import type { ReactNode } from 'react'

export const metadata: Metadata = {
	robots: {
		index: false,
	},
	title: 'Not found',
}

export default function NotFound(): ReactNode {
	return (
		<article className="doc">
			<h1>Not found</h1>
			<p className="lead">No page lives at this URL.</p>
			<p>
				Go to the <Link href="/">home page</Link>, or let an agent start from <a href="/llms.txt">/llms.txt</a>.
			</p>
		</article>
	)
}
