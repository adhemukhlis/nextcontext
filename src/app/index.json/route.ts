import { getDocs, getModuleDocs } from '@/lib/content'
import { textResponse } from '@/lib/responses'
import { absoluteUrl, modules, site } from '@/lib/site'
import { tasks } from '@/lib/tasks'

export function GET(): Response {
	const catalog = {
		description: site.description,
		modules: modules.map((module) => ({
			llms: absoluteUrl(`/${module.slug}/llms.txt`),
			pages: getModuleDocs(module.slug).map((doc) => ({
				...(doc.buildsOn && {
					buildsOn: doc.buildsOn,
				}),
				description: doc.description,
				markdown: absoluteUrl(doc.markdownPath),
				rev: doc.rev,
				slug: doc.slug,
				title: doc.title,
				tokens: doc.tokens,
				updated: doc.updated,
				url: absoluteUrl(doc.path),
			})),
			slug: module.slug,
			summary: module.summary,
			title: module.title,
			url: absoluteUrl(`/${module.slug}`),
		})),
		name: site.name,
		nextVersion: site.nextVersion,
		tasks: tasks.map(({ pages, task }) => ({
			pages: pages.map((page) => absoluteUrl(`/${page}.md`)),
			task,
		})),
		tokenEstimate: 'characters / 4',
		totalTokens: getDocs().reduce((sum, doc) => sum + doc.tokens, 0),
		updated: site.contentUpdated,
		url: absoluteUrl('/'),
	}
	return textResponse(`${JSON.stringify(catalog, null, 2)}\n`, 'json')
}
