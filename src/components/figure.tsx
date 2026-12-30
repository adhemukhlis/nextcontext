import type { ReactNode } from 'react'

type FigureProps = {
	/** A file in `public/figures`, without its extension. `bun .design/build.ts` draws them. */
	name: string
	size: number
	lazy?: boolean
}

/** A decorative drawing at its natural size. It repeats the heading next to it, so its `alt` is empty. */
export function Figure({ lazy = false, name, size }: FigureProps): ReactNode {
	return (
		<img
			alt=""
			className="figure"
			draggable={false}
			height={size}
			loading={lazy ? 'lazy' : 'eager'}
			src={`/figures/${name}.svg`}
			width={size}
		/>
	)
}
