import { notFound } from 'next/navigation'

import { getDoc, getDocs, getModule } from '@/lib/content'
import { ogImage, ogSize } from '@/lib/og'
import { site } from '@/lib/site'

import type { ImageResponse } from 'next/og'

export const alt = `${site.name} page`
export const size = ogSize
export const contentType = 'image/png'

export function generateStaticParams(): {
	module: string
	slug: string
}[] {
	return getDocs().map((doc) => ({
		module: doc.module,
		slug: doc.slug,
	}))
}

export default async function OpengraphImage({
	params,
}: {
	params: Promise<{
		module: string
		slug: string
	}>
}): Promise<ImageResponse> {
	const { module: moduleSlug, slug } = await params
	const doc = getDoc(moduleSlug, slug)
	const module = getModule(moduleSlug)
	if (!doc || !module) {
		notFound()
	}
	return ogImage({
		eyebrow: `${site.name} · ${module.title}`,
		subtitle: doc.description,
		title: doc.title,
	})
}
