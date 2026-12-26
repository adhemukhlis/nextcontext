---
title: Styling
description: Style with global CSS for tokens and base rules and CSS Modules for components, with no CSS framework
order: 1
updated: 2026-12-26
---

Plain CSS covers it: custom properties for the design, CSS Modules for scope.

## Rules

- Import one `global.css` in the root layout, for tokens, the [reset](/assets/css-reset) and element styles only. A class selector does not belong there.
- Style each component in a `<name>.module.css` file beside it, also in a small app.
- Declare colors, spacing and type as custom properties on `:root`; redefine them for dark mode.
- Put global rules in `@layer base`, so any module rule wins regardless of load order.
- Express state with attributes the markup already has, such as `aria-current` or `data-state`.
- Pass runtime values through `style` as a custom property.
- Check the final CSS in `next build`; the order can differ in `next dev`.

## Do / Don't

| Do | Don't |
| --- | --- |
| CSS Modules and nesting | Tailwind, Sass or CSS-in-JS |
| `@container` and `clamp()` | Measuring the window in JavaScript |
| One component owning a style | The same module imported in many places |

## Snippet

```css
/* app/global.css */
@layer base {
	:root {
		color-scheme: light dark;
		--surface: light-dark(#fff, #16181d);
		--accent: light-dark(#0b57d0, #8ab4f8);
	}
	body {
		background: var(--surface);
	}
}
```

```css
/* app/_components/meter.module.css */
.meter {
	block-size: 0.5rem;
	inline-size: var(--value);
	background: var(--accent);

	&[data-state='full'] {
		background: crimson;
	}
}
```

```tsx
// app/_components/meter.tsx
import type { CSSProperties } from 'react'
import styles from './meter.module.css'

export function Meter({ value }: { value: number }) {
	const style = { '--value': `${value}%` } as CSSProperties
	return <div className={styles.meter} data-state={value >= 100 ? 'full' : undefined} style={style} />
}
```

## Gotchas

- Global CSS imported in a page stays loaded after you navigate away.
- CSS order follows import order, so sorting imports can change which rule wins.
- A strict `style-src` CSP blocks `style` attributes in the server HTML.

## Sources

- [CSS](https://nextjs.org/docs/app/getting-started/css)
