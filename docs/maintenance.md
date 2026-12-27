# Maintenance

Log of `maintain-loop` passes, newest first.

## 2026-12-27, third pass

- Next.js 16.5.3, Biome 2.6.12, Bun 1.5.0
- Reviewed: endpoints/proxy, endpoints/route-handlers, errors/error-handling, mutations/after, mutations/forms, mutations/revalidation, navigation/navigation-hooks, navigation/redirects, security/authentication, security/data-access-layer
- Updates, features, deprecated: nothing to do
- Improve: `revalidation` warns about `revalidatePath` with `'page'`; its webhook snippet answers 400, not 500, to a body that is not JSON
- Tested with `next start`, 16.5.3: `revalidatePath('/products/[slug]', 'page')` on the code of the `cached-listing` guide gives 500 on every product page, 3 of 3. It works with `params` under `<Suspense>` (5 of 5), or without `partialPrefetching`
- Not explained: after `{ expire: 0 }` from a Route Handler, the first visit to a dynamic route in a scratch app got the data of the build. The code of the `docker-cdn` guide shows the new price at once. Timing, shared data, `cacheLife` and a second tag are not the cause. Do not add it to `content/`
- Gaps tried: odd input to search, page paths, `Accept` and `/mcp`; 320 px, print, Lighthouse (100 in all four categories)
- Left as is: `Accept` matches `text/markdown` without its `q` value; 17 overlap pairs, short rules that each page needs alone
- Open: MCP and AI Catalog versions not checked in this pass; the two results above not tested on Vercel; `/evals` results predate the content changes

## 2026-12-27, second pass

- Next.js 16.5.3, Biome 2.6.12, Bun 1.5.0, MCP 2026-07-28
- Reviewed: caching/keeping-pages-static, caching/private-remote-caches, caching/static-shell-ppr, components/interactivity, components/server-client-boundary, data/data-fetching, data/request-apis, data/streaming-suspense, discoverable/sitemap-robots-og, endpoints/backend-for-frontend
- Updates, features, deprecated: nothing to do
- Improve: `ensureStatic = 'navigation'` waits on an unlisted URL and needs one static param; `lib/env.ts` reads each variable by name; `backend-for-frontend` reads its token through `env`; one `<Suspense>` per independent region; `use(browser())` as a place to read `window`; `DuckAssistBot` in `robots.ts`
- Tested in a scratch app (clean Turbopack builds, 16.5.3): a `'use cache: remote'` key contains the build ID when an imported module passes all of `process.env`. Read by name, the key still changes with each clean build unless `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` is fixed. The docs do not mention the second condition
- Not reproduced in a scratch app (16.5.3, `partialPrefetching`, five clicks each at 50, 150 and 400 ms latency): `params` under `<Suspense>` without `prefetch={true}` delays the content by about 300 ms. This site showed it, but in the scratch app the default link had loaded the prerendered page before the click, and both variants took 9 to 16 ms. A clean build, `params` outside `'use cache'` and a 57 KB page made no difference. Do not add it to `content/`
- Redundancy: a repeated `cookies()` rule removed; 20 overlap pairs left
- Left as is: guides that read `process.env` directly, because each must run on its own and some are at their budget
- Open: the training preference signal in `robots.txt` that Google plans for early 2027; AI Catalog 1.0 (not released); `/evals` results predate these content changes

## 2026-12-27

- Next.js 16.5.3, Biome 2.6.12, Bun 1.5.0, MCP 2026-07-28
- Reviewed: discoverable/llms-txt-markdown, discoverable/metadata-seo, mutations/server-actions, routing/file-conventions, security/csp-security-headers, assets/images-fonts-scripts, assets/web-vitals-analytics, caching/cache-life-tags, caching/caching-cache-components, caching/cdn-caching
- Updates: `actions/checkout` v7 without persisted credentials
- Features: no new stable feature; `staleTimes` and `unstable_rethrow` moved to `watch`, `env` in `next.config.ts` to `dont`
- Improve: snippets reach the database through `lib/`; `Vary: Accept` rule for Markdown endpoints; when to use `connection()`; origin from the Vercel domain, baked in with `compiler.defineServer`; `/mcp` stops reading a body at 1 MiB; removed the `maintain-loop` script
- Standards: AI Catalog 0.9 is current, and the catalog entries are valid against the ARD 1.0 schema; seven crawler names added to `robots.ts` (Amazon, Meta, Mistral)
- Docker: the image builds and passes the behaviour checks on arm64, also with a read-only root and `--tmpfs /tmp`
- Declined: `OAI-AdsBot` and `Google-CloudVertexBot` in `robots.ts` (ad landing pages; crawls that a site owner requests)
- Writing: API names in inline code, "visitor" for people who use a site
- Redundancy: naming and `params` rules now on one page each; 22 overlap pairs left, short rules that each page needs alone
- Open: crawler names of DuckDuckGo and Bing (not checked); the training preference signal in `robots.txt` that Google plans for early 2027; AI Catalog 1.0 (not released)
