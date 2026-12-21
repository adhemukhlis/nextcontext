import { notFound } from 'next/navigation'

import { getPillar } from '@/lib/content'
import { ogImage, ogSize } from '@/lib/og'
import { pillars, site } from '@/lib/site'

import type { ImageResponse } from 'next/og'

export const alt = `${site.name} pillar`
export const size = ogSize
export const contentType = 'image/png'

export function generateStaticParams(): {
	pillar: string
}[] {
	return pillars.map((pillar) => ({
		pillar: pillar.slug,
	}))
}

export default async function OpengraphImage({
	params,
}: {
	params: Promise<{
		pillar: string
	}>
}): Promise<ImageResponse> {
	const pillar = getPillar((await params).pillar)
	if (!pillar) {
		notFound()
	}
	return ogImage({
		eyebrow: site.name,
		subtitle: pillar.summary,
		title: pillar.title,
	})
}
