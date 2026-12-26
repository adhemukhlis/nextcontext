---
title: CSS Reset
description: A small reset in @layer base that keeps links, lists and form controls recognizable
order: 2
updated: 2026-12-26
---

Fix defaults that get in the way; keep those that show what users can do.

## Rules

- Put it in `global.css`, above your tokens and element styles, in `@layer base`.
- Keep link underlines, list markers and control borders until a component replaces them.
- Leave the root `font-size` alone and size in `rem`, so the user's own setting counts.
- Never block zoom with `maximumScale` or `userScalable` in `viewport`.

## Do / Don't

| Do | Don't |
| --- | --- |
| `font: inherit` on controls | `all: unset` on `button` |
| `:focus-visible` outline | `outline: none` |
| `:where()` for broad selectors | `* { margin: 0 }`, which moves dialogs into a corner |

## Snippet

```css
/* app/global.css */
@layer base {
	*, ::before, ::after {
		box-sizing: border-box;
	}
	:where(:not(dialog, [popover])) {
		margin: 0;
	}
	html {
		-webkit-text-size-adjust: 100%;
	}
	body {
		min-block-size: 100svh;
		line-height: 1.5;
	}
	h1, h2, h3, h4 {
		line-height: 1.2;
		text-wrap: balance;
	}
	p, h1, h2, h3, h4, li, dd {
		overflow-wrap: break-word;
	}
	img, picture, video, canvas {
		display: block;
		max-inline-size: 100%;
	}
	img, video {
		block-size: auto;
	}
	button, input, select, textarea {
		font: inherit;
	}
	textarea {
		resize: vertical;
	}
	:focus-visible {
		outline: 2px solid;
		outline-offset: 2px;
	}
	[hidden]:not([hidden='until-found']) {
		display: none !important;
	}
	@media (prefers-reduced-motion: reduce) {
		*, ::before, ::after {
			transition-duration: 0.01ms !important;
			animation-duration: 0.01ms !important;
			animation-iteration-count: 1 !important;
		}
	}
}
```

## Gotchas

- Write only the prefixed `text-size-adjust`: beside the standard one, the build can drop it, and iOS Safari needs it.
- In a layer, `!important` beats unlayered rules, so modules cannot undo those lines.
- Safari stops announcing a list with `list-style: none`; add `role="list"`.

## Sources

- [CSS](https://nextjs.org/docs/app/getting-started/css)
- [generateViewport](https://nextjs.org/docs/app/api-reference/functions/generate-viewport)
- [text-size-adjust](https://developer.mozilla.org/en-US/docs/Web/CSS/text-size-adjust)
