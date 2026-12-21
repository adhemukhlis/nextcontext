# Syllabus

Draft, 2026-12-21. The full topic structure of nextref, built from every page of the official Next.js 16.5.3 App Router docs. Each official page is classified in [`syllabus-inventory.tsv`](./syllabus-inventory.tsv). This draft still has to be refined against the README philosophy; the open decisions at the end come first.

## From the docs to nextref

|                                                                                            | Pages | Tokens (chars ÷ 4) |
| ------------------------------------------------------------------------------------------ | ----- | ------------------ |
| Official App Router docs (Getting Started, Guides, API Reference, Architecture, Community) | 319   | ~860,000           |
| Kept as source material (`core`)                                                           | 184   | ~600,000           |
| nextref target: ~50 reference pages at ~600 tokens                                         | ~50   | ~30,000            |

The Pages Router docs (168 pages, ~350,000 tokens) are left out entirely.

Every official page gets one decision:

| Decision | Meaning                                                                                | Pages |
| -------- | -------------------------------------------------------------------------------------- | ----- |
| `core`   | Source for a nextref reference page or guide                                           | 184   |
| `dont`   | Legacy or alternative way; appears only as a "don't" line pointing to the modern way   | 24    |
| `watch`  | Experimental; left out until it is stable                                              | 9     |
| `skip`   | Out of scope: migration and upgrades, platform adapters, niche tuning, section indexes | 102   |

## Modules

Ordered as a learning path: an agent or developer reading top to bottom builds an app in this order. Pages marked **(exists)** are already in `content/`; the rest are new. Slugs are working names.

### 1. Foundations

| Page                    | Decides                                                                                                                         | Main sources                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| `project-setup`         | create-next-app with Bun, TypeScript, `src/`, the baseline `next.config.ts` (`cacheComponents`, `typedRoutes`, `reactCompiler`) | installation, next.config.js, typedRoutes, reactCompiler, TypeScript |
| `project-structure`     | Folder layout, colocation, private folders, where shared code lives                                                             | project-structure, src folder, public folder                         |
| `mental-model`          | Static shell, App Shell, PPR, navigation stages, dynamic by default                                                             | rendering-philosophy, glossary                                       |
| `environment-variables` | Server-only vs `NEXT_PUBLIC_`, build time vs runtime                                                                            | environment-variables, env                                           |
| `dependencies`          | `serverExternalPackages`, `transpilePackages`, third-party libraries, bundle size                                               | third-party-libraries, package-bundling                              |

### 2. Routing

| Page                            | Decides                                                    | Main sources                                             |
| ------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------- |
| `file-conventions` **(exists)** | Which file does what in a segment                          | layout, page, template, default, route groups            |
| `dynamic-routes`                | `params` as a Promise, `generateStaticParams`, root params | dynamic-routes, generate-static-params, next/root-params |
| `parallel-intercepting-routes`  | Slots, modals, `default.tsx`                               | parallel-routes, intercepting-routes                     |
| `internationalization`          | `[lang]` root segment, locale negotiation                  | internationalization, next/root-params                   |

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
| `forms`                       | `<Form>`, `useActionState`, validation, pending state           | forms, Form component                                                                   |
| `revalidation`                | `updateTag` vs `revalidateTag` vs `revalidatePath` vs `refresh` | revalidating, how-revalidation-works, updateTag, revalidateTag, revalidatePath, refresh |
| `after`                       | Work after the response: logging, analytics, side effects       | after                                                                                   |

### 8. Errors

| Page             | Decides                                                                          | Main sources                                           |
| ---------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `error-handling` | Expected errors as return values, uncaught errors in `error.tsx` or `catchError` | error-handling, error.js, catchError, unstable_rethrow |
| `not-found`      | `notFound()` and `not-found.tsx`, real 404 status                                | not-found.js, notFound                                 |

### 9. Security

| Page                                | Decides                                                                        | Main sources                                         |
| ----------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------- |
| `data-access-layer` **(exists)**    | All data access through a server-only layer                                    | data-security                                        |
| `authentication`                    | Sessions, checks in the DAL, optimistic checks in proxy, with Cache Components | authentication, authentication-with-cache-components |
| `csp-security-headers` **(exists)** | Static CSP vs nonce, security headers                                          | content-security-policy, headers                     |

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

| Page                                | Decides                                       | Main sources                                |
| ----------------------------------- | --------------------------------------------- | ------------------------------------------- |
| `styling`                           | The one styling approach (see open decisions) | css                                         |
| `images-fonts-scripts` **(exists)** | `next/image`, `next/font`, `next/script`      | images, fonts, Image, Font, Script, scripts |
| `web-vitals-analytics`              | Measuring real-user performance               | analytics, useReportWebVitals               |

### 13. Build, deploy and operate

| Page                                | Decides                                                                    | Main sources                                                     |
| ----------------------------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `self-hosting-docker` **(exists)**  | Standalone output, Docker, non-root                                        | self-hosting, output                                             |
| `deploying`                         | Platform choice, `deploymentId` and version skew, `assetPrefix`/`basePath` | deploying, deploying-to-platforms, deploymentId                  |
| `observability`                     | `instrumentation.ts`, OpenTelemetry, logging                               | instrumentation, open-telemetry, instrumentation-client, logging |
| `production-checklist` **(exists)** | What to check before launch                                                | production-checklist, building                                   |

### 14. Quality and agents

| Page                 | Decides                                                                 | Main sources                        |
| -------------------- | ----------------------------------------------------------------------- | ----------------------------------- |
| `testing`            | One stack: Vitest for units, Playwright for end-to-end                  | testing, vitest, playwright         |
| `debugging-devtools` | Debugger setup, Next.js DevTools                                        | debugging, devtools                 |
| `coding-agents`      | The Next.js MCP server, agent introspection, pointing agents at nextref | ai-agents, mcp, react-introspection |

Total: 50 reference pages. 14 existing pages map directly and `route-handlers-proxy` splits in two, so 35 are new.

## Guides

Each guide builds one feature end to end and links the reference pages it applies.

| Guide                                                        | Applies modules        |
| ------------------------------------------------------------ | ---------------------- |
| Form with a Server Action, validation and revalidation       | 7, 8, 9                |
| Authentication with a Data Access Layer and protected routes | 9, 10, 6               |
| Cached listing with tag-based revalidation                   | 5, 6, 7                |
| Internationalized site                                       | 2, 10, 11              |
| Self-hosting with Docker behind a CDN                        | 6, 13                  |
| Streaming AI endpoint                                        | 10 (source: ai-models) |
| Multi-tenant app (later; the official page is still a stub)  | 2, 10                  |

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
| Jest, Cypress                                                                                              | Vitest, Playwright                                               | testing              |

## Watch list (experimental)

Left out until stable, then reconsidered: `authInterrupts` (so `forbidden()`, `unauthorized()` and their files), `taint`, `agentRules`, `agentFeedback`, `agentUpgrade`.

## Open decisions

These shape whole modules, so they come before writing pages.

1. **Structure**: replace the five pillars with these 14 modules, or keep the pillars and tag modules inside them. Recommended: modules as the navigation, since the pillars already live in the README as the principles every page follows.
2. **Experimental policy**: stable APIs only (recommended), or include experimental ones marked as such.
3. **Styling**: Tailwind CSS v4, CSS Modules, or plain global CSS.
4. **Partial Prefetching**: recommend `partialPrefetching: true` for every app, or leave the default.
5. **Stack in examples**: which validation library (for example Zod), auth approach (a library or hand-rolled sessions), and database access the guides use, or keep examples library-free.
6. **Bun**: state Bun as the recommended runtime and package manager in `project-setup`, or stay neutral.
7. **Linting**: Biome (as this repo uses) or the official ESLint plugin.
