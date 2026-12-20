import { ImageResponse } from 'next/og'

import { site } from '@/lib/site'

export const alt = `${site.name}: ${site.tagline}`
export const size = {
	height: 630,
	width: 1200,
}
export const contentType = 'image/png'

export default function OpengraphImage(): ImageResponse {
	return new ImageResponse(
		<div
			style={{
				background: '#111111',
				color: '#fafafa',
				display: 'flex',
				flexDirection: 'column',
				height: '100%',
				justifyContent: 'center',
				padding: 80,
				width: '100%',
			}}>
			<div
				style={{
					fontSize: 96,
					fontWeight: 700,
				}}>
				{site.name}
			</div>
			<div
				style={{
					fontSize: 44,
					marginTop: 24,
					opacity: 0.85,
				}}>
				{site.tagline}
			</div>
			<div
				style={{
					fontSize: 28,
					marginTop: 48,
					opacity: 0.6,
				}}>{`Next.js ${site.nextVersion} · Cache Components · llms.txt · Markdown per page`}</div>
		</div>,
		size,
	)
}
