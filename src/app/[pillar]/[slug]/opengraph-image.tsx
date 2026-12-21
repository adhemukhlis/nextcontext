import { notFound } from 'next/navigation'

import { getDoc, getDocs, getPillar } from '@/lib/content'
import { ogImage, ogSize } from '@/lib/og'
import { site } from '@/lib/site'

import type { ImageResponse } from 'next/og'

export const alt = `${site.name} page`
export const size = ogSize
export const contentType = 'image/png'

export function generateStaticParams(): {
	pillar: string
	slug: string
}[] {
	return getDocs().map((doc) => ({
		pillar: doc.pillar,
		slug: doc.slug,
	}))
}

export default async function OpengraphImage({
	params,
}: {
	params: Promise<{
		pillar: string
		slug: string
	}>
}): Promise<ImageResponse> {
	const { pillar: pillarSlug, slug } = await params
	const doc = getDoc(pillarSlug, slug)
	const pillar = getPillar(pillarSlug)
	if (!doc || !pillar) {
		notFound()
	}
	return ogImage({
		eyebrow: `${site.name} · ${pillar.title}`,
		subtitle: doc.description,
		title: doc.title,
	})
}
