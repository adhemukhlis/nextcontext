---
title: Code Style
description: How every file is formatted and writes functions, types, names, imports, IDs, dates and colors, and the Biome setup that enforces it
order: 3
updated: 2026-12-29
---

Where several spellings work, use this one, and let Biome enforce it.

## Rules

- Declare functions with `function`, so they stand out from variables.
- Use an arrow only where needed: a callback, a variable with a function type, or a lexical `this`.
- Add `useMemo`, `useCallback` or `memo` only for precise control; the React Compiler does the rest.
- Format with tabs, single quotes and no semicolons.
- Order imports: Node.js and packages, then `@/` and relative paths, then types, with a blank line between groups.
- Write colors as `oklch(lightness chroma hue)`, with the lightness in percent. Use hex only where OKLCH fails, such as in `next/og`.
- When you agree on a convention, turn on its Biome rule.
- Also turn on the rules that catch lost promises, missed `switch` cases and errors that are never thrown.

## Do / Don't

| Do | Don't |
| --- | --- |
| `function total() {}` | `const total = () => {}` |
| `type Item = { … }` | `interface Item { … }` |
| `product-card.tsx` | `ProductCard.tsx` |
| `@/lib/dal` | `../../lib/dal` |
| `node:crypto` | `crypto` |
| `Bun.randomUUIDv7()`, sortable by time | `crypto.randomUUID()` |
| `Intl.DateTimeFormat` | `toLocaleDateString()` |
| `count ?? 10` | `count \|\| 10`, which also replaces `0` |
| `margin-block-start` | `margin-top` |
| `oklch(47% 0.19 262)` | `#154fc3` |

## Snippet

Merge into `linter.rules` in `biome.jsonc`:

```json
{
	"nursery": {
		"useConsistentFunctionStyle": { "level": "error", "options": { "style": "declaration" } },
		"noJsRestrictedProperties": { "level": "error", "options": { "entries": [
			{ "object": "crypto", "property": "randomUUID" },
			{ "property": "toLocaleDateString" }
		] } },
		"noFloatingPromises": "error",
		"noMisusedPromises": "error",
		"useAwaitThenable": "error",
		"useExhaustiveSwitchCases": "error",
		"noMissingThrow": "error",
		"noInvalidFetchOptions": "error",
		"useNullishCoalescing": "error",
		"useLogicalProperties": "error",
		"useConsistentLightnessNotation": "error"
	},
	"suspicious": { "noShadow": "error" },
	"style": {
		"noHexColors": "error",
		"noNestedTernary": "error",
		"useConsistentTypeDefinitions": { "level": "error", "options": { "style": "type" } },
		"useFilenamingConvention": { "level": "error", "options": { "filenameCases": ["kebab-case"] } },
		"noRestrictedImports": { "level": "error", "options": { "patterns": [{ "group": ["../**"] }] } },
		"useNodejsImportProtocol": "error"
	}
}
```

Merge into the top level of `biome.jsonc`, then run `bunx biome check --write`:

```json
{
	"formatter": { "indentStyle": "tab" },
	"javascript": { "formatter": { "quoteStyle": "single", "semicolons": "asNeeded" } },
	"assist": { "actions": { "source": { "organizeImports": { "level": "on", "options": { "groups": [
		{ "type": false, "source": [":NODE:", ":PACKAGE_WITH_PROTOCOL:", ":PACKAGE:"] },
		":BLANK_LINE:",
		{ "type": false, "source": [":ALIAS:", ":PATH:"] },
		":BLANK_LINE:",
		{ "type": true }
	] } } } } }
}
```

## Gotchas

- Snippets on this site keep imports in one block to stay short; Biome regroups them.
- Sorting moves CSS Module imports, and CSS order follows import order. Do not let two modules depend on it.
- A bare import such as `import './global.css'` stays in place, and Biome sorts the imports above and below it separately.
- The scaffold installs an older Biome. Update it first, as in [Project Setup](/foundations/project-setup); newer releases lint SVG, so exclude `public`.
- `nursery` rules may change between releases.
- The scaffold's CSS breaks two rules: rewrite its hex colors by hand, and run `bunx biome lint --write --unsafe --only=nursery/useLogicalProperties`.
- The build adds a hex fallback for older browsers to colors in CSS, but not to `themeColor` or `manifest.ts`.
- OKLCH lightness is not a contrast ratio; still check text for 4.5:1.
- Biome checks file names, not folder names.
- Extending a global type such as `Window` needs `interface`; add a `biome-ignore` there.

## Sources

- [Installation](https://nextjs.org/docs/app/getting-started/installation)
- [Biome function style](https://biomejs.dev/linter/rules/use-consistent-function-style/)
- [oklch()](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/oklch)
- [ImageResponse](https://nextjs.org/docs/app/api-reference/functions/image-response)
- [Biome import order](https://biomejs.dev/assist/actions/organize-imports/)
- [Biome file names](https://biomejs.dev/linter/rules/use-filenaming-convention/)
- [Bun.randomUUIDv7](https://bun.com/docs/runtime/utils)
- [React Compiler](https://react.dev/learn/react-compiler/introduction)
