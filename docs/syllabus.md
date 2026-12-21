# Syllabus

Draft, 2026-12-21. The full topic structure of nextref, built from every page of the official Next.js 16.5.3 App Router docs. Each official page is classified in [`syllabus-inventory.tsv`](./syllabus-inventory.tsv). This draft still has to be refined against the README philosophy; the open decisions at the end come first.

## Constraints

Set by the maintainer; every module below follows them.

- **App Router only.** The Pages Router is ignored.
- **Turbopack only.** Webpack is ignored: no `webpack` config, no custom webpack, no Babel config or Babel plugins.
- **Framework-agnostic of third-party packages.** Pages use Next.js, React and Web Platform APIs. The only allowed packages are **Biome** (lint and format), **Valibot** (validation) and **date-fns** (dates). No CSS framework, UI kit, auth library, ORM, i18n library, state library or data-fetching library.

## From the docs to nextref

|                                                                                            | Pages | Tokens (chars ÷ 4) |
| ------------------------------------------------------------------------------------------ | ----- | ------------------ |
| Official App Router docs (Getting Started, Guides, API Reference, Architecture, Community) | 319   | ~860,000           |
| Kept as source material (`core`)                                                           | 179   | ~580,000           |
| nextref target: ~50 reference pages at ~600 tokens                                         | ~50   | ~30,000            |

The Pages Router docs (168 pages, ~350,000 tokens) are left out entirely.

Every official page gets one decision:

| Decision | Meaning                                                                                | Pages |
| -------- | -------------------------------------------------------------------------------------- | ----- |
| `core`   | Source for a nextref reference page or guide                                           | 179   |
| `dont`   | Legacy or alternative way; appears only as a "don't" line pointing to the modern way   | 26    |
| `watch`  | Experimental; left out until it is stable                                              | 9     |
| `skip`   | Out of scope: migration and upgrades, platform adapters, niche tuning, section indexes | 105   |

## Modules

Ordered as a learning path: an agent or developer reading top to bottom builds an app in this order. Pages marked **(exists)** are already in `content/`; the rest are new. Slugs are working names.

### 1. Foundations

| Page                    | Decides                                                                                                               | Main sources                                          |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| `project-setup`         | create-next-app with Bun, TypeScript, `src/`, Biome, the baseline `next.config.ts` (`cacheComponents`, `typedRoutes`) | installation, next.config.js, typedRoutes, TypeScript |
| `project-structure`     | Folder layout, colocation, private folders, where shared code lives                                                   | project-structure, src folder, public folder          |
| `mental-model`          | Static shell, App Shell, PPR, navigation stages, dynamic by default                                                   | rendering-philosophy, glossary                        |
| `environment-variables` | Server-only vs `NEXT_PUBLIC_`, build time vs runtime, validated with Valibot at startup                               | environment-variables, env                            |
| `dependencies`          | The allowed packages (Valibot, date-fns), `serverExternalPackages`, `transpilePackages`, bundle size                  | package-bundling                                      |

### 2. Routing

| Page                            | Decides                                                                                    | Main sources                                             |
| ------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| `file-conventions` **(exists)** | Which file does what in a segment                                                          | layout, page, template, default, route groups            |
| `dynamic-routes`                | `params` as a Promise, `generateStaticParams`, root params                                 | dynamic-routes, generate-static-params, next/root-params |
| `parallel-intercepting-routes`  | Slots, modals, `default.tsx`                                                               | parallel-routes, intercepting-routes                     |
| `internationalization`          | `[lang]` root segment, locale negotiation in proxy, `Intl` for formatting, no i18n library | internationalization, next/root-params                   |

### 3. Navigation

| Page                        | Decides                                                                              | Main sources                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `link-prefetching`          | `<Link>`, Partial Prefetching, the App Shell, the `prefetch` segment option          | Link, prefetching, optimizing-prefetching, adopting-partial-prefetching, partialPrefetching |
| `instant-navigation`        | The `instant` option, loading boundaries, `useLinkStatus`                            | instant-navigation, instant, useLinkStatus                                                  |
| `navigation-hooks`          | `useRouter`, `usePathname`, `useSearchParams`, `useParams`, and when not to use them | navigation, useRouter, usePathname, useSearchParams, useParams                              |
| `redirects`                 | `redirect` vs `permanentRedirect` vs config redirects vs proxy                       | redirecting, redirect, permanentRedirect, redirects                                         |
| `view-transitions-ui-state` | View transitions, state preserved with Activity                                      | view-transitions, preserving-ui-state                                                       |

### 4. Server and Client Components

| Page                                  | Decides                                                            | Main sources                                                         |
| ------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `server-client-boundary` **(exists)** | Where `'use client'` goes, what crosses the boundary               | server-and-client-components, server-and-client-boundary, use client |
| `interactivity`                       | Interactive islands, lazy loading, avoiding flash before hydration | interactive-apps, lazy-loading, preventing-flash-before-hydration    |

### 5. Data fetching and streaming

| Page                         | Decides                                                                                      | Main sources                                |
| ---------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------- |
| `data-fetching` **(exists)** | Fetch in Server Components, parallel vs sequential, no client fetching libraries             | fetching-data                               |
| `streaming-suspense`         | Suspense boundaries, `loading.tsx`, what blocks the shell                                    | streaming, loading.js                       |
| `request-apis`               | `cookies`, `headers`, `connection`, `io`, `draftMode`, and how each affects the static shell | cookies, headers, connection, io, draftMode |

### 6. Caching

| Page                                    | Decides                                                             | Main sources                                                                       |
| --------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `caching-cache-components` **(exists)** | `use cache` and where it goes                                       | caching, use cache, cacheComponents                                                |
| `cache-life-tags`                       | `cacheLife` profiles, `cacheTag` naming                             | cacheLife (function and config), cacheTag                                          |
| `private-remote-caches`                 | `use cache: private` and `use cache: remote`, custom cache handlers | use cache: private, use cache: remote, cacheHandlers                               |
| `static-shell-ppr` **(exists)**         | Optimizing the static shell                                         | optimizing-the-static-shell                                                        |
| `keeping-pages-static`                  | `ensureStatic`, public pages, ISR with Cache Components             | keeping-pages-static, ensureStatic, public-static-pages, ISR with Cache Components |
| `cdn-caching`                           | Cache headers, varying, a CDN in front                              | cdn-caching, expireTime                                                            |

### 7. Mutations

| Page                          | Decides                                                         | Main sources                                                                            |
| ----------------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `server-actions` **(exists)** | Server Actions as the only mutation path                        | mutating-data, server-actions, use server, serverActions                                |
| `forms`                       | `<Form>`, `useActionState`, Valibot validation, pending state   | forms, Form component                                                                   |
| `revalidation`                | `updateTag` vs `revalidateTag` vs `revalidatePath` vs `refresh` | revalidating, how-revalidation-works, updateTag, revalidateTag, revalidatePath, refresh |
| `after`                       | Work after the response: logging, analytics, side effects       | after                                                                                   |

### 8. Errors

| Page             | Decides                                                                          | Main sources                                           |
| ---------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `error-handling` | Expected errors as return values, uncaught errors in `error.tsx` or `catchError` | error-handling, error.js, catchError, unstable_rethrow |
| `not-found`      | `notFound()` and `not-found.tsx`, real 404 status                                | not-found.js, notFound                                 |

### 9. Security

| Page                                | Decides                                                                                                    | Main sources                                         |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `data-access-layer` **(exists)**    | All data access through a server-only layer                                                                | data-security                                        |
| `authentication`                    | Hand-rolled sessions (Web Crypto, cookies), checks in the DAL, optimistic checks in proxy, no auth library | authentication, authentication-with-cache-components |
| `csp-security-headers` **(exists)** | Static CSP vs nonce, security headers                                                                      | content-security-policy, headers                     |

### 10. Server endpoints

| Page                   | Decides                                                                  | Main sources                                             |
| ---------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------- |
| `route-handlers`       | When a Route Handler, when a Server Action, `NextRequest`/`NextResponse` | route-handlers, route.js, NextRequest, NextResponse      |
| `proxy`                | What belongs in `proxy.ts` and what belongs in `next.config.ts`          | proxy (getting started and reference), rewrites, headers |
| `backend-for-frontend` | Next.js as a BFF, background jobs, `maxDuration`                         | backend-for-frontend, background-jobs, maxDuration       |

The existing `route-handlers-proxy` page splits into the first two.

### 11. Discoverable

| Page                             | Decides                                             | Main sources                                                                         |
| -------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `metadata-seo` **(exists)**      | `metadata` vs `generateMetadata`, viewport, JSON-LD | metadata-and-og-images, generateMetadata, generateViewport, json-ld                  |
| `sitemap-robots-og` **(exists)** | Metadata files, OG images with `ImageResponse`      | metadata files, sitemap, robots, opengraph-image, app-icons, manifest, ImageResponse |
| `llms-txt-markdown` **(exists)** | Serving content to agents                           | (nextref's own pattern)                                                              |

### 12. Assets and UI

| Page                                | Decides                                                         | Main sources                                |
| ----------------------------------- | --------------------------------------------------------------- | ------------------------------------------- |
| `styling`                           | Built-in CSS only: global CSS and CSS Modules, no CSS framework | css                                         |
| `images-fonts-scripts` **(exists)** | `next/image`, `next/font`, `next/script`                        | images, fonts, Image, Font, Script, scripts |
| `web-vitals-analytics`              | Measuring real-user performance                                 | analytics, useReportWebVitals               |

### 13. Build, deploy and operate

| Page                                | Decides                                                                               | Main sources                                     |
| ----------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `self-hosting-docker` **(exists)**  | Standalone output, Docker, non-root                                                   | self-hosting, output                             |
| `deploying`                         | Platform choice, `deploymentId` and version skew, `assetPrefix`/`basePath`            | deploying, deploying-to-platforms, deploymentId  |
| `observability`                     | `instrumentation.ts`, `instrumentation-client.ts`, logging; no OpenTelemetry packages | instrumentation, instrumentation-client, logging |
| `production-checklist` **(exists)** | What to check before launch                                                           | production-checklist, building                   |

### 14. Quality and agents

| Page                 | Decides                                                                 | Main sources                        |
| -------------------- | ----------------------------------------------------------------------- | ----------------------------------- |
| `testing`            | One test stack (see open decisions)                                     | testing, vitest, playwright         |
| `debugging-devtools` | Debugger setup, Next.js DevTools                                        | debugging, devtools                 |
| `coding-agents`      | The Next.js MCP server, agent introspection, pointing agents at nextref | ai-agents, mcp, react-introspection |

Total: 50 reference pages. 14 existing pages map directly and `route-handlers-proxy` splits in two, so 35 are new.

## Guides

Each guide builds one feature end to end and links the reference pages it applies.

| Guide                                                        | Applies modules |
| ------------------------------------------------------------ | --------------- |
| Form with a Server Action, validation and revalidation       | 7, 8, 9         |
| Authentication with a Data Access Layer and protected routes | 9, 10, 6        |
| Cached listing with tag-based revalidation                   | 5, 6, 7         |
| Internationalized site                                       | 2, 10, 11       |
| Self-hosting with Docker behind a CDN                        | 6, 13           |
| Multi-tenant app (later; the official page is still a stub)  | 2, 10           |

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
| Jest, Cypress                                                                                              | The chosen test stack                                            | testing              |
| Webpack config, Babel config, React Compiler (a Babel plugin)                                              | Turbopack defaults                                               | project-setup        |
| ESLint and `eslint-config-next`                                                                            | Biome                                                            | project-setup        |
| Tailwind or any CSS framework, UI kits                                                                     | Global CSS and CSS Modules                                       | styling              |
| Zod, Yup or other validation libraries                                                                     | Valibot                                                          | forms                |
| Moment, Day.js, Luxon                                                                                      | date-fns, `Intl` for display                                     | foundations          |
| next-intl and other i18n libraries                                                                         | `[lang]` segment, proxy, `Intl`                                  | internationalization |
| Auth libraries                                                                                             | Sessions with Web Crypto and cookies in the DAL                  | authentication       |
| `@vercel/*` and `@next/third-parties` packages                                                             | Built-in APIs; vendor-neutral                                    | deploying, assets    |

## Watch list (experimental)

Left out until stable, then reconsidered: `authInterrupts` (so `forbidden()`, `unauthorized()` and their files), `taint`, `agentRules`, `agentFeedback`, `agentUpgrade`.

## Open decisions

These shape whole modules, so they come before writing pages. Settled by the constraints: linting (Biome), validation (Valibot), dates (date-fns), styling (built-in CSS), no auth or ORM library.

1. **Structure**: replace the five pillars with these 14 modules, or keep the pillars and tag modules inside them. Recommended: modules as the navigation, since the pillars already live in the README as the principles every page follows.
2. **Testing**: every test runner is a package. Options: `bun test` for units (built into Bun, no package) plus Playwright as a fourth allowed package for end-to-end; `bun test` only; or no testing module.
3. **Partial Prefetching**: recommend `partialPrefetching: true` for every app, or leave the default.
4. **Proposed constraints**: see below.

### Proposed constraints

Candidates the maintainer has not ruled on yet:

| Constraint                                                                                              | Why                                                                    |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Stable APIs only; experimental and canary features stay on the watch list                               | Keeps rules from breaking on a minor release                           |
| Cache Components always on                                                                              | Every caching and rendering rule assumes it                            |
| Node.js runtime only, no Edge                                                                           | Edge is deprecated for segments; one runtime                           |
| Bun as package manager and script runner; production runtime decided separately                         | Bun runs Next.js but is not an officially supported production runtime |
| TypeScript only, strict, with `typedRoutes`; no JavaScript snippets                                     | Halves snippet size and catches route typos                            |
| Server-first: no client state library, no client data fetching for initial data                         | Follows from agnostic plus Server Components                           |
| Web Platform APIs before packages: `fetch`, `Request`/`Response`, `FormData`, `URL`, Web Crypto, `Intl` | Makes "agnostic" concrete                                              |
| `server-only` and `client-only` imports without installing them                                         | Next.js handles them internally                                        |
| Database-agnostic: the DAL is shown against an interface, never a specific database or ORM              | Agnostic stance applied to data                                        |
| Vendor-neutral deployment: self-hosting first, no platform-specific APIs                                | Same app runs on any host                                              |
| Valibot at every trust boundary: Server Actions, Route Handlers, `searchParams`, environment variables  | One validation rule everywhere                                         |
| date-fns for date arithmetic, `Intl.DateTimeFormat` for display                                         | Two date tools with clear roles                                        |
| No Next.js MCP server in recommendations (it is the `next-devtools-mcp` package)                        | Applies the package rule to agent tooling                              |
