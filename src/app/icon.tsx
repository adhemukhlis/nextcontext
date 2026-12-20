import { ImageResponse } from 'next/og'

export const size = {
	height: 32,
	width: 32,
}
export const contentType = 'image/png'

export default function Icon(): ImageResponse {
	return new ImageResponse(
		<div
			style={{
				alignItems: 'center',
				background: '#111111',
				borderRadius: 6,
				color: '#fafafa',
				display: 'flex',
				fontSize: 20,
				fontWeight: 700,
				height: '100%',
				justifyContent: 'center',
				width: '100%',
			}}>
			n
		</div>,
		size,
	)
}
