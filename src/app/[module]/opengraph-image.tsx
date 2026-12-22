import { notFound } from 'next/navigation'

import { getModule } from '@/lib/content'
import { ogImage, ogSize } from '@/lib/og'
import { modules, site } from '@/lib/site'

import type { ImageResponse } from 'next/og'

export const alt = `${site.name} module`
export const size = ogSize
export const contentType = 'image/png'

export function generateStaticParams(): {
	module: string
}[] {
	return modules.map((module) => ({
		module: module.slug,
	}))
}

export default async function OpengraphImage({
	params,
}: {
	params: Promise<{
		module: string
	}>
}): Promise<ImageResponse> {
	const module = getModule((await params).module)
	if (!module) {
		notFound()
	}
	return ogImage({
		eyebrow: site.name,
		subtitle: module.summary,
		title: module.title,
	})
}
