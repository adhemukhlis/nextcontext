---
title: Debugging and DevTools
description: Pick the right tool for a build error, a slow navigation, a hydration mismatch or a server breakpoint
order: 2
updated: 2026-12-22
---

Read what Next.js already prints before you add logging.

## Rules

- Reproduce in `next dev` first; it shows source-mapped stacks and names the fix options.
- Fix the first Issue in the overlay, then look again; later ones are often its echoes.
- Treat Insights as bugs: they mark navigations that wait on the server.
- Reproduce caching and prefetching problems with `next build` and `next start`.
- Run the dev server on Node.js when you need breakpoints.

## Decision

| Symptom | Tool |
| --- | --- |
| Build stops on a prerender error | `next build --debug-prerender` |
| Navigation feels slow | Navigation Inspector in the DevTools menu |
| Which layout or page rendered this | Route Info in the DevTools menu |
| Server code misbehaves | `next dev --inspect`, then `chrome://inspect` |
| Client bundle is large | `next analyze` |
| Hydration mismatch | The diff in the overlay; look for dates, locale and `window` |
| Error only in production | The `digest`, matched with the server log |

## Snippet

```json
{
	"version": "0.2.0",
	"configurations": [
		{
			"name": "Next.js: server",
			"type": "node-terminal",
			"request": "launch",
			"command": "bunx next dev --inspect"
		},
		{
			"name": "Next.js: client",
			"type": "chrome",
			"request": "launch",
			"url": "http://localhost:3000"
		}
	]
}
```

## Gotchas

- Save the snippet as `.vscode/launch.json`.
- `bun --bun next dev --inspect` starts no debugger; plain `bunx next` runs on Node.js.
- For `--inspect-brk`, set `NODE_OPTIONS=--inspect-brk`.
- Never deploy a `--debug-prerender` build: it is not minified and is for debugging only.
- A hard reload, or "Disable cache" in the browser, skips server caches in `next dev` and hides Insights.
- The DevTools badge can cover a button in tests; drag it, or set `devIndicators.position`.

## Sources

- [Debugging](https://nextjs.org/docs/app/guides/debugging)
- [DevTools](https://nextjs.org/docs/app/guides/devtools)
- [next CLI](https://nextjs.org/docs/app/api-reference/cli/next)
