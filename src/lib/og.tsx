import { ImageResponse } from 'next/og'

import { ogFonts } from '@/lib/og-fonts'
import { site } from '@/lib/site'

export const ogSize = {
	height: 630,
	width: 1200,
}

type OgCard = {
	eyebrow: string
	title: string
	subtitle: string
}

/** Shared Open Graph card, rendered at build time for the home, module and page segments. */
export function ogImage({ eyebrow, title, subtitle }: OgCard): ImageResponse {
	return new ImageResponse(
		<div
			style={{
				background: '#111111',
				color: '#ffffff',
				display: 'flex',
				flexDirection: 'column',
				height: '100%',
				justifyContent: 'center',
				padding: 80,
				width: '100%',
			}}>
			<div
				style={{
					color: '#a4a4a4',
					fontSize: 30,
				}}>
				{eyebrow}
			</div>
			<div
				style={{
					fontSize: 72,
					fontWeight: 500,
					lineHeight: 1.1,
					marginTop: 24,
				}}>
				{title}
			</div>
			<div
				style={{
					color: '#a4a4a4',
					fontSize: 34,
					lineHeight: 1.3,
					marginTop: 32,
				}}>
				{subtitle}
			</div>
			<div
				style={{
					color: '#a4a4a4',
					fontSize: 24,
					marginTop: 56,
				}}>{`Next.js ${site.nextVersion} · Cache Components · llms.txt · Markdown per page`}</div>
		</div>,
		{
			...ogSize,
			fonts: ogFonts,
		},
	)
}
