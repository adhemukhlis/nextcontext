import { getPillar, llmsPillar } from '@/lib/content'
import { notFoundResponse, textResponse } from '@/lib/responses'
import { pillars } from '@/lib/site'

export function generateStaticParams(): {
	pillar: string
}[] {
	return pillars.map((pillar) => ({
		pillar: pillar.slug,
	}))
}

export async function GET(_request: Request, { params }: RouteContext<'/[pillar]/llms.txt'>): Promise<Response> {
	const pillar = getPillar((await params).pillar)
	return pillar ? textResponse(llmsPillar(pillar), 'plain') : notFoundResponse()
}
