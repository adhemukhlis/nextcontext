---
title: Web Vitals and Analytics
description: Collect Core Web Vitals and page views from real visitors with built-in hooks and your own endpoint
order: 4
updated: 2026-12-22
---

Lab tools find problems; field data shows who hits them.

## Rules

- Call `useReportWebVitals` in one small client component, rendered in the root layout.
- Define the callback outside the component; a new one reports metrics again.
- Send with `navigator.sendBeacon`; it outlives the page.
- Validate the body; anyone can post to the endpoint.
- Judge the 75th percentile per route, not the mean.
- Send no personal data or query strings.

## Decision

| Metric | Good at p75 | First thing to check |
| --- | --- | --- |
| LCP | 2.5 s | Hero image, or slow data in `<Suspense>` |
| INP | 200 ms | Client JavaScript, missing transitions |
| CLS | 0.1 | Image sizes, fallbacks of another height |

## Snippet

```tsx
// app/_components/web-vitals.tsx
'use client'
import { useReportWebVitals } from 'next/web-vitals'

const report: Parameters<typeof useReportWebVitals>[0] = ({ id, name, value, navigationURL }) => {
	const { pathname } = new URL(navigationURL ?? location.href)
	navigator.sendBeacon('/api/vitals', JSON.stringify({ id, name, value, path: pathname }))
}

export function WebVitals() {
	useReportWebVitals(report)
	return null
}
```

```ts
// app/api/vitals/route.ts
import * as v from 'valibot'
import { saveVital } from '@/lib/vitals'

const Vital = v.object({
	id: v.pipe(v.string(), v.maxLength(64)),
	name: v.picklist(['TTFB', 'FCP', 'LCP', 'CLS', 'INP']),
	value: v.number(),
	path: v.pipe(v.string(), v.maxLength(200)),
})

export async function POST(request: Request) {
	const vital = v.safeParse(Vital, await request.json().catch(() => null))
	if (!vital.success) return new Response(null, { status: 400 })
	await saveVital(vital.output)
	return new Response(null, { status: 204 })
}
```

## Gotchas

- Metrics can arrive after a navigation; `location` may already be the next page.
- For page views, export `onRouterTransitionStart` from `instrumentation-client.ts`.

## Sources

- [Analytics](https://nextjs.org/docs/app/guides/analytics)
- [useReportWebVitals](https://nextjs.org/docs/app/api-reference/functions/use-report-web-vitals)
- [Web Vitals](https://web.dev/articles/vitals)
