import { readFileSync } from 'node:fs'
import { join } from 'node:path'

function read(file: string): Buffer {
	return readFileSync(join(process.cwd(), 'src/fonts', file))
}

/** DM Mono for `ImageResponse`, which reads TTF, OTF or WOFF but not the WOFF2 files from next/font. */
export const ogFonts = [
	{
		data: read('DMMono-Regular.ttf'),
		name: 'DM Mono',
		weight: 400 as const,
	},
	{
		data: read('DMMono-Medium.ttf'),
		name: 'DM Mono',
		weight: 500 as const,
	},
]
