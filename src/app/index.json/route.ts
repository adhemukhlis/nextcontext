import { getDocs, getPillarDocs } from '@/lib/content'
import { textResponse } from '@/lib/responses'
import { absoluteUrl, pillars, site } from '@/lib/site'

export function GET(): Response {
	const catalog = {
		description: site.description,
		name: site.name,
		nextVersion: site.nextVersion,
		pillars: pillars.map((pillar) => ({
			llms: absoluteUrl(`/${pillar.slug}/llms.txt`),
			pages: getPillarDocs(pillar.slug).map((doc) => ({
				description: doc.description,
				markdown: absoluteUrl(doc.markdownPath),
				slug: doc.slug,
				title: doc.title,
				tokens: doc.tokens,
				updated: doc.updated,
				url: absoluteUrl(doc.path),
			})),
			slug: pillar.slug,
			summary: pillar.summary,
			title: pillar.title,
			url: absoluteUrl(`/${pillar.slug}`),
		})),
		tokenEstimate: 'characters / 4',
		totalTokens: getDocs().reduce((sum, doc) => sum + doc.tokens, 0),
		updated: site.contentUpdated,
		url: absoluteUrl('/'),
	}
	return textResponse(`${JSON.stringify(catalog, null, 2)}\n`, 'json')
}
