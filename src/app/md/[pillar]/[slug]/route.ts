import { getDoc, getDocs } from '@/lib/content'
import { notFoundResponse, textResponse } from '@/lib/responses'
import { absoluteUrl } from '@/lib/site'

// Internal target of the `*.md` and `Accept: text/markdown` rewrites in next.config.ts.
export function generateStaticParams(): {
	pillar: string
	slug: string
}[] {
	return getDocs().map((doc) => ({
		pillar: doc.pillar,
		slug: doc.slug,
	}))
}

export async function GET(_request: Request, { params }: RouteContext<'/md/[pillar]/[slug]'>): Promise<Response> {
	const { pillar, slug } = await params
	const doc = getDoc(pillar, slug)
	return doc ? textResponse(doc.markdown, 'markdown', absoluteUrl(doc.path)) : notFoundResponse()
}
