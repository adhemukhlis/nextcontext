# Syllabus

Draft, 2026-12-21. The full topic structure of nextcontext, built from every page of the official Next.js 16.5.3 App Router docs. Each official page is classified in [`syllabus-inventory.tsv`](./syllabus-inventory.tsv). This draft still has to be refined against the README philosophy; the open decisions at the end come first.

## Constraints

The syllabus follows the Constraints in the [README](../README.md#constraints): App Router and Turbopack only, stable APIs only, no third-party packages except Biome, Valibot, date-fns and Playwright (plus the Next.js MCP server for agent tooling), Bun everywhere, Cache Components on, TypeScript strict.

## From the docs to nextcontext

|                                                                                            | Pages      | Tokens (chars ÷ 4) |
| ------------------------------------------------------------------------------------------ | ---------- | ------------------ |
| Official App Router docs (Getting Started, Guides, API Reference, Architecture, Community) | 320        | ~860,000           |
| Kept as source material (`core`)                                                           | 179        | ~580,000           |
| nextcontext today: one ~600-token page per decision (count follows the content, no quota)  | 50 drafted | ~30,000            |

The Pages Router docs (168 pages, ~350,000 tokens) are left out entirely.

Every official page gets one decision:

| Decision | Meaning                                                                                | Pages |
| -------- | -------------------------------------------------------------------------------------- | ----- |
| `core`   | Source for a nextcontext reference page or guide                                       | 179   |
| `dont`   | Legacy or alternative way; appears only as a "don't" line pointing to the modern way   | 27    |
| `watch`  | Experimental; left out until it is stable                                              | 8     |
| `skip`   | Out of scope: migration and upgrades, platform adapters, niche tuning, section indexes | 106   |

## Modules

Ordered as a learning path: an agent or developer reading top to bottom builds an app in this order. There is no quota of modules or pages: a page exists only if it carries a decision the philosophy supports, and modules split or merge as the content needs. Pages marked **(exists)** are already in `content/`.

### 1. Foundations

| Page                                 | Decides                                                                                                                                                                   | Main sources                                                                                                  |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `project-setup` **(exists)**         | create-next-app with Bun, TypeScript strict, `src/`, Biome, the baseline `next.config.ts` (`cacheComponents`, `typedRoutes`); Bun as the production runtime, tested there | installation, next.config.js, typedRoutes, TypeScript, next CLI, Turbopack, supported browsers, accessibility |
| `project-structure` **(exists)**     | Folder layout, kebab-case names, colocation, private folders, shared code                                                                                                 | project-structure, src folder, public folder                                                                  |
| `code-style` **(exists)**            | `function` over arrows, `type`, kebab-case, `@/` and `node:` imports, UUIDv7, `Intl` dates, format and import order; the Biome setup that enforces them                   | installation, Biome rules                                                                                     |
| `mental-model` **(exists)**          | Static shell, App Shell, PPR, navigation stages, dynamic by default                                                                                                       | rendering-philosophy, glossary                                                                                |
| `environment-variables` **(exists)** | Server-only vs `NEXT_PUBLIC_`, build time vs runtime, validated with Valibot at startup                                                                                   | environment-variables, env                                                                                    |
| `dependencies` **(exists)**          | The allowed packages (Valibot, date-fns), `serverExternalPackages`, `transpilePackages`, bundle size                                                                      | package-bundling                                                                                              |

### 2. Routing

| Page                                        | Decides                                                                                    | Main sources                                             |
| ------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `file-conventions` **(exists)**             | Which file does what in a segment                                                          | layout, page, template, default, route groups            |
| `dynamic-routes` **(exists)**               | `params` as a Promise, `generateStaticParams`, root params                                 | dynamic-routes, generate-static-params, next/root-params |
| `parallel-intercepting-routes` **(exists)** | Slots, modals, `default.tsx`                                                               | parallel-routes, intercepting-routes                     |
| `internationalization` **(exists)**         | `[lang]` root segment, locale negotiation in proxy, `Intl` for formatting, no i18n library | internationalization, next/root-params                   |

### 3. Navigation

| Page                                     | Decides                                                                                                                         | Main sources                                                                                |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `link-prefetching` **(exists)**          | `<Link>`; when to turn on Partial Prefetching (`partialPrefetching`) and when not; the App Shell; the `prefetch` segment option | Link, prefetching, optimizing-prefetching, adopting-partial-prefetching, partialPrefetching |
| `instant-navigation` **(exists)**        | The `instant` option, loading boundaries, `useLinkStatus`                                                                       | instant-navigation, instant, useLinkStatus                                                  |
| `navigation-hooks` **(exists)**          | `useRouter`, `usePathname`, `useSearchParams`, `useParams`, and when not to use them                                            | navigation, useRouter, usePathname, useSearchParams, useParams                              |
| `redirects` **(exists)**                 | `redirect` vs `permanentRedirect` vs config redirects vs proxy                                                                  | redirecting, redirect, permanentRedirect, redirects                                         |
| `view-transitions-ui-state` **(exists)** | View transitions, state preserved with Activity                                                                                 | view-transitions, preserving-ui-state                                                       |

### 4. Server and Client Components

| Page                                  | Decides                                                            | Main sources                                                         |
| ------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `server-client-boundary` **(exists)** | Where `'use client'` goes, what crosses the boundary               | server-and-client-components, server-and-client-boundary, use client |
| `interactivity` **(exists)**          | Interactive islands, lazy loading, avoiding flash before hydration | interactive-apps, lazy-loading, preventing-flash-before-hydration    |

### 5. Data fetching and streaming

| Page                              | Decides                                                                                      | Main sources                                |
| --------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `data-fetching` **(exists)**      | Fetch in Server Components, parallel vs sequential, no client fetching libraries             | fetching-data                               |
| `streaming-suspense` **(exists)** | Suspense boundaries, `loading.tsx`, what blocks the shell                                    | streaming, loading.js                       |
| `request-apis` **(exists)**       | `cookies`, `headers`, `connection`, `io`, `draftMode`, and how each affects the static shell | cookies, headers, connection, io, draftMode |

### 6. Caching

| Page                                    | Decides                                                             | Main sources                                                                       |
| --------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `caching-cache-components` **(exists)** | `use cache` and where it goes                                       | caching, use cache, cacheComponents                                                |
| `cache-life-tags` **(exists)**          | `cacheLife` profiles, `cacheTag` naming                             | cacheLife (function and config), cacheTag                                          |
| `private-remote-caches` **(exists)**    | `use cache: private` and `use cache: remote`, custom cache handlers | use cache: private, use cache: remote, cacheHandlers                               |
| `static-shell-ppr` **(exists)**         | Optimizing the static shell; when to turn on Partial Prefetching    | optimizing-the-static-shell                                                        |
| `keeping-pages-static` **(exists)**     | `ensureStatic`, public pages, ISR with Cache Components             | keeping-pages-static, ensureStatic, public-static-pages, ISR with Cache Components |
| `cdn-caching` **(exists)**              | Cache headers, varying, a CDN in front                              | cdn-caching, expireTime                                                            |

### 7. Mutations

| Page                          | Decides                                                         | Main sources                                                                            |
| ----------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `server-actions` **(exists)** | Server Actions as the only mutation path                        | mutating-data, server-actions, use server, serverActions                                |
| `forms` **(exists)**          | `<Form>`, `useActionState`, Valibot validation, pending state   | forms, Form component                                                                   |
| `revalidation` **(exists)**   | `updateTag` vs `revalidateTag` vs `revalidatePath` vs `refresh` | revalidating, how-revalidation-works, updateTag, revalidateTag, revalidatePath, refresh |
| `after` **(exists)**          | Work after the response: logging, analytics, side effects       | after                                                                                   |

### 8. Errors

| Page                          | Decides                                                                                                                                   | Main sources                                                                   |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `error-handling` **(exists)** | Expected errors as return values, uncaught errors in `error.tsx` or `catchError`, `notFound()` with `not-found.tsx` and a real 404 status | error-handling, error.js, catchError, unstable_rethrow, not-found.js, notFound |

### 9. Security

| Page                                | Decides                                                                                                    | Main sources                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `data-access-layer` **(exists)**    | All data access through a server-only layer                                                                | data-security                                        |
| `authentication` **(exists)**       | Hand-rolled sessions (Web Crypto, cookies), checks in the DAL, optimistic checks in proxy, no auth library | authentication, authentication-with-cache-components |
| `csp-security-headers` **(exists)** | Static CSP vs nonce, security headers                                                                      | content-security-policy, headers                     |

### 10. Server endpoints

| Page                                | Decides                                                                  | Main sources                                             |
| ----------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------- |
| `route-handlers` **(exists)**       | When a Route Handler, when a Server Action, `NextRequest`/`NextResponse` | route-handlers, route.js, NextRequest, NextResponse      |
| `proxy` **(exists)**                | What belongs in `proxy.ts` and what belongs in `next.config.ts`          | proxy (getting started and reference), rewrites, headers |
| `backend-for-frontend` **(exists)** | Next.js as a BFF, background jobs, `maxDuration`                         | backend-for-frontend, background-jobs, maxDuration       |

### 11. Discoverable

| Page                             | Decides                                                      | Main sources                                                                         |
| -------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| `metadata-seo` **(exists)**      | `metadata` vs `generateMetadata`, viewport, JSON-LD          | metadata-and-og-images, generateMetadata, generateViewport, json-ld                  |
| `sitemap-robots-og` **(exists)** | Metadata files, web manifest, OG images with `ImageResponse` | metadata files, sitemap, robots, opengraph-image, app-icons, manifest, ImageResponse |
| `llms-txt-markdown` **(exists)** | Serving content to agents                                    | (nextcontext's own pattern)                                                          |

### 12. Assets and UI

| Page                                | Decides                                                                          | Main sources                                |
| ----------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------- |
| `styling` **(exists)**              | Built-in CSS only: global CSS and CSS Modules, no CSS framework                  | css                                         |
| `css-reset` **(exists)**            | A small reset in `@layer base` that keeps links, lists and controls recognizable | css                                         |
| `images-fonts-scripts` **(exists)** | `next/image`, `next/font`, `next/script`                                         | images, fonts, Image, Font, Script, scripts |
| `web-vitals-analytics` **(exists)** | Measuring real-user performance                                                  | analytics, useReportWebVitals               |

### 13. Build, deploy and operate

| Page                                | Decides                                                                                   | Main sources                                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `self-hosting-docker` **(exists)**  | Standalone output as one Bun executable, Docker, non-root                                 | self-hosting, output                             |
| `deploying` **(exists)**            | Platform choice, `deploymentId` and version skew, server region, `assetPrefix`/`basePath` | deploying, deploying-to-platforms, deploymentId  |
| `observability` **(exists)**        | `instrumentation.ts`, `instrumentation-client.ts`, logging; no OpenTelemetry packages     | instrumentation, instrumentation-client, logging |
| `production-checklist` **(exists)** | What to check before launch                                                               | production-checklist, building                   |

### 14. Quality and agents

| Page                              | Decides                                                                                                              | Main sources                        |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| `testing` **(exists)**            | `bun test` for units, Playwright for end-to-end                                                                      | testing, vitest, playwright         |
| `debugging-devtools` **(exists)** | Debugger setup, Next.js DevTools                                                                                     | debugging, devtools                 |
| `coding-agents` **(exists)**      | The Next.js MCP server as the path for optimizing and improving, agent introspection, pointing agents at nextcontext | ai-agents, mcp, react-introspection |

All 49 drafted reference pages exist as of 2026-12-22, plus `code-style` and `css-reset`. The count is a snapshot, not a target.

## Guides

Each guide builds one feature end to end and links the reference pages it applies.

| Guide                                                                                                                    | Applies modules |
| ------------------------------------------------------------------------------------------------------------------------ | --------------- |
| `form-server-action` **(exists)**: form with a Server Action, validation and revalidation                                | 7, 8, 9         |
| `sessions-passwords`, `sign-in-pages`, `google-sign-in`, `one-time-codes`, `passkeys` **(exist)**: native authentication | 9, 10, 6        |
| `cached-listing` **(exists)**: cached listing with tag-based revalidation                                                | 5, 6, 7         |
| `multilingual-site` **(exists)**: two languages with static pages, typed dictionaries and `Intl`                         | 2, 10, 11       |
| `docker-cdn` **(exists)**: one Bun executable behind a CDN, purged after a write                                         | 6, 13           |
| Multi-tenant app (later; the official page is still a stub)                                                              | 2, 10           |

## Only as "don't"

These official topics appear only as a "don't" line inside the page that covers the modern way:

| Don't                                                                                                      | Do instead                                                       | In page              |
| ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------- |
| Previous caching model, ISR with `revalidate`, `unstable_cache`, `unstable_noStore`, `fetch` cache options | `use cache`, `cacheLife`, `cacheTag`                             | caching pages        |
| `dynamic`, `revalidate`, `fetchCache`, `dynamicParams`, `runtime`, `preferredRegion` segment config        | Cache Components defaults; `instant`, `ensureStatic`, `prefetch` | caching, navigation  |
| Edge runtime                                                                                               | Node.js runtime                                                  | deploying            |
| Custom server, custom webpack                                                                              | Framework features, Turbopack                                    | project-setup, proxy |
| Static export, SPA mode                                                                                    | Server output, prerendered by default                            | deploying            |
| SWR or TanStack Query for initial data                                                                     | Fetch in Server Components                                       | data-fetching        |
| CSS-in-JS, Sass, Tailwind v3                                                                               | The chosen styling approach                                      | styling              |
| Jest, Cypress, Vitest                                                                                      | `bun test`, Playwright                                           | testing              |
| Webpack config, Babel config, React Compiler (a Babel plugin)                                              | Turbopack defaults                                               | project-setup        |
| ESLint and `eslint-config-next`                                                                            | Biome                                                            | project-setup        |
| Tailwind or any CSS framework, UI kits                                                                     | Global CSS and CSS Modules                                       | styling              |
| Zod, Yup or other validation libraries                                                                     | Valibot                                                          | forms                |
| Moment, Day.js, Luxon                                                                                      | date-fns, `Intl` for display                                     | foundations          |
| next-intl and other i18n libraries                                                                         | `[lang]` segment, proxy, `Intl`                                  | internationalization |
| Auth libraries                                                                                             | Sessions, OAuth, TOTP and passkeys on built-in APIs              | authentication       |
| `@vercel/*` and `@next/third-parties` packages                                                             | Built-in APIs; vendor-neutral                                    | deploying, assets    |

## Watch list (experimental)

Stable APIs only, so these are left out until stable, then reconsidered: `authInterrupts` (so `forbidden()`, `unauthorized()` and their files), `taint`, `agentFeedback`, `agentUpgrade`.

## Decisions

Settled with the maintainer on 2026-12-21:

| Question                            | Decision                                                                                     |
| ----------------------------------- | -------------------------------------------------------------------------------------------- |
| Structure                           | Learning path by topic, no quota of modules or pages                                         |
| Testing                             | `bun test` for units, Playwright for end-to-end                                              |
| Partial Prefetching                 | No blanket rule: the page states when to turn it on and when not                             |
| Bun                                 | Bun everywhere, including production; the docs list it as a verified adapter, so say to test |
| Next.js MCP server                  | Allowed as agent tooling, the path for optimizing and improving                              |
| Linting, validation, dates, styling | Biome, Valibot, date-fns with `Intl`, built-in CSS                                           |
| Runtime and platform                | Stable APIs only, Cache Components on, Node.js runtime, vendor-neutral                       |
| Code                                | TypeScript strict only, server-first, Web Platform APIs first, `server-only` without install |
| Data                                | Database-agnostic DAL, Valibot at every trust boundary                                       |
| Foundations sources                 | Accessibility, supported browsers, the CLI and Turbopack fold into `project-setup`           |
| Errors module                       | One `error-handling` page, `not-found` merged into it                                        |
| Thin pages                          | `dependencies` and `after` stay their own pages                                              |
