import { ogImage, ogSize } from '@/lib/og'
import { site } from '@/lib/site'

import type { ImageResponse } from 'next/og'

export const alt = `${site.name}: ${site.tagline}`
export const size = ogSize
export const contentType = 'image/png'

export default function OpengraphImage(): ImageResponse {
	return ogImage({
		eyebrow: 'Unofficial reference',
		subtitle: site.tagline,
		title: site.name,
	})
}
