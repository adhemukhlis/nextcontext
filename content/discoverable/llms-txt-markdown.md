---

title: llms.txt and Markdown Endpoints
description: Serve agents an llms.txt index, llms-full.txt, and per-page Markdown via .md URLs or the Accept header
order: 3
updated: 2026-12-20
---

Decides how a Next.js site exposes clean Markdown to AI agents next to its HTML.

## Rules

- Serve `/llms.txt` from `app/llms.txt/route.ts`: an H1 site name, a blockquote summary, then H2 sections of `[name](url)` links.
- Offer `/llms-full.txt` with every page concatenated for single-fetch agents.
- Expose each page as Markdown at its `.md` URL and when the request sends `Accept: text/markdown`.
- Route both through `beforeFiles` rewrites to one internal Markdown **Route Handler**.
- Return `Content-Type: text/markdown; charset=utf-8`.
- Keep handlers prerenderable: no request reads, data in a `'use cache'` helper, slugs from `generateStaticParams`.

## Decision

| Request | Served by |
| --- | --- |
| `/llms.txt` | `app/llms.txt/route.ts` |
| `/docs/a.md` | Rewrite to `app/md/[...slug]/route.ts` |
| `Accept: text/markdown` | Header rewrite to the same handler |

## Snippet

```ts
// next.config.ts
import type { NextConfig } from 'next'

const config: NextConfig = {
	cacheComponents: true,
	async rewrites() {
		return {
			beforeFiles: [
				{
					source: '/docs/:path(.+)\\.md',
					destination: '/md/docs/:path',
				},
				{
					source: '/docs/:path*',
					has: [
						{
							type: 'header',
							key: 'accept',
							value: '(.*)text/markdown(.*)',
						},
					],
					destination: '/md/docs/:path*',
				},
			],
		}
	},
}
export default config
```

## Gotchas

- Shared caches must key on `Accept`, or HTML and Markdown responses get swapped; check your CDN's Vary handling.
- `beforeFiles` keeps checking later entries after a match, so keep sources from overlapping the rewritten path.
- `'use cache'` cannot sit in a Route Handler body; move it into a helper.
- Reading `request.headers` or `req.url` in the handler stops prerendering.

## Sources

- [rewrites](https://nextjs.org/docs/app/api-reference/config/next-config-js/rewrites)
- [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [route.js](https://nextjs.org/docs/app/api-reference/file-conventions/route)
- [AI Coding Agents](https://nextjs.org/docs/app/guides/ai-agents)
