// Only what the entry uses, instead of a dependency on the Bun types.
declare module '*.tar.gz' {
	const path: string
	export default path
}

declare const Bun: {
	Archive: new (
		data: Uint8Array,
	) => {
		extract: (dir: string) => Promise<number>
	}
	file: (path: string) => {
		bytes: () => Promise<Uint8Array>
	}
}
