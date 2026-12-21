---

title: Production Checklist
description: What to verify before shipping: route table, Suspense, bundles, Web Vitals, SEO, headers, error UI and instrumentation
order: 3
updated: 2026-12-20
---

Run this list against a real production build before every launch.

## Rules

- Read the `next build` route table: each page should be `○` or `◐`, and every `ƒ` intentional.
- Wrap request-time reads in `<Suspense>` and keep `'use client'` boundaries low; pass Client Components only the props they use.
- Inspect bundles with `next analyze` (Turbopack, 16.1+); use `@next/bundle-analyzer` only on webpack builds.
- Measure with **Lighthouse** in incognito against `next build && next start`, never `next dev`.
- Report field data with `useReportWebVitals` from a small `'use client'` component in the root layout.
- Add `error.tsx`, `app/global-error.tsx` and `not-found.tsx`, plus metadata, sitemap, robots and security headers or a CSP.
- Export `register` and `onRequestError` from `instrumentation.ts` to ship server errors to your observability tool.

## Snippet

```tsx
// app/_components/web-vitals.tsx
'use client'

import { useReportWebVitals } from 'next/web-vitals'

type Report = Parameters<typeof useReportWebVitals>[0]

const send: Report = (metric) => {
	navigator.sendBeacon('/api/vitals', JSON.stringify(metric))
}

export function WebVitals() {
	useReportWebVitals(send)
	return null
}
```

## Gotchas

- `next build` no longer prints JS bundle sizes (removed in 16.0); use the analyzer.
- Keep the vitals callback a stable reference, or metrics are reported twice.
- Layout or Proxy checks do not protect Server Actions; verify auth inside each action.
- Lighthouse is a lab test; trust field Core Web Vitals when they disagree.

## Sources

- [Production checklist](https://nextjs.org/docs/app/guides/production-checklist)
- [Optimizing package bundling](https://nextjs.org/docs/app/guides/package-bundling)
- [next CLI](https://nextjs.org/docs/app/api-reference/cli/next)
- [useReportWebVitals](https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals)
- [instrumentation.js](https://nextjs.org/docs/app/api-reference/file-conventions/instrumentation)
- [headers](https://nextjs.org/docs/app/api-reference/config/next-config-js/headers)
