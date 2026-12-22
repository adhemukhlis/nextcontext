import { getDoc, getDocs } from '@/lib/content'
import { notFoundResponse, textResponse } from '@/lib/responses'
import { absoluteUrl } from '@/lib/site'

// Internal target of the `*.md` and `Accept: text/markdown` rewrites in next.config.ts.
export function generateStaticParams(): {
	module: string
	slug: string
}[] {
	return getDocs().map((doc) => ({
		module: doc.module,
		slug: doc.slug,
	}))
}

export async function GET(_request: Request, { params }: RouteContext<'/md/[module]/[slug]'>): Promise<Response> {
	const { module, slug } = await params
	const doc = getDoc(module, slug)
	return doc ? textResponse(doc.markdown, 'markdown', absoluteUrl(doc.path)) : notFoundResponse()
}
