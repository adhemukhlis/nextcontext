---

title: Images, Fonts and Scripts
description: next/image sizing and preload, next/font self-hosting, and next/script strategies that keep third parties off the critical path
order: 2
updated: 2026-12-20
---

Use the built-in components for every image, font and third-party script; each prevents a layout-shift or blocking cost.

## Rules

- Give every `next/image` `width` and `height`, or `fill` plus a `sizes` matching the rendered width.
- Mark the LCP hero with `preload` (`priority` is deprecated in 16); use `loading="eager"` to only stop lazy loading.
- Allow remote hosts with narrow `images.remotePatterns`, including path and `search`.
- Load fonts with **next/font**: files are fetched at build and self-hosted, so browsers never call Google.
- Define each font once in a shared module and prefer variable fonts, or use a system stack for zero font bytes.
- Keep `next/script` on the default `afterInteractive`; use `lazyOnload` for chat and social widgets.
- Reserve `beforeInteractive` for critical site-wide scripts in the root layout.

## Snippet

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google'
import Script from 'next/script'

const inter = Inter({
	subsets: [
		'latin',
	],
	variable: '--font-inter',
})

export default function RootLayout({ children }: LayoutProps<'/'>) {
	return (
		<html
			lang="en"
			className={inter.variable}>
			<body>
				{children}
				<Script
					src="https://chat.example.com/w.js"
					strategy="lazyOnload"
				/>
			</body>
		</html>
	)
}
```

## Gotchas

- A `fill` image without `sizes` is treated as viewport-wide, so phones download oversized files.
- `images.qualities` defaults to `[75]` in 16; other `quality` values snap to the nearest allowed entry.
- `<Script>` event handlers need a Client Component; inline scripts need an `id`.
- Each third-party script costs main-thread time; scope it to the layout that needs it.

## Sources

- [Image Component](https://nextjs.org/docs/app/api-reference/components/image)
- [Font Module](https://nextjs.org/docs/app/api-reference/components/font)
- [Script Component](https://nextjs.org/docs/app/api-reference/components/script)
- [How to load and optimize scripts](https://nextjs.org/docs/app/guides/scripts)
