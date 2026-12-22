---
title: Internationalization
description: Route by locale with a [lang] root segment, server dictionaries and Intl, without an i18n library
order: 4
updated: 2026-12-22
---

Put the locale in the URL, so each language is a static page.

## Rules

- Nest pages and the root layout under `app/[lang]`.
- Return every locale from `generateStaticParams` in the root layout.
- Read the locale with `lang()` from `next/root-params`; it also works inside `'use cache'`.
- Redirect URLs without a locale in `proxy.ts`.
- Load dictionaries on the server, and call `notFound()` there for an unknown locale.
- Format dates, numbers and plurals with `Intl`.
- Set `<html lang>` and `alternates.languages` metadata.

## Decision

| Code runs in | Get the locale from |
| --- | --- |
| Server Component, cached function | `lang()` |
| Server Action, Route Handler | An argument or the URL; `lang()` fails |
| Client Component | A prop or `useParams()` |

## Snippet

```ts
// proxy.ts
import { NextResponse, type NextRequest } from 'next/server'
import { locales } from '@/lib/locales' // ['en', 'id'], default first

export function proxy(request: NextRequest) {
	const url = request.nextUrl.clone()
	if (locales.includes(url.pathname.split('/')[1])) return
	const accepted = (request.headers.get('accept-language') ?? '')
		.split(',')
		.map((part) => part.trim().slice(0, 2).toLowerCase())
	const locale = accepted.find((code) => locales.includes(code)) ?? locales[0]
	url.pathname = `/${locale}${url.pathname}`
	return NextResponse.redirect(url)
}

export const config = { matcher: '/((?!_next|api|.*\\..*).*)' }
```

```tsx
// app/[lang]/layout.tsx
import { lang } from 'next/root-params'
import { locales } from '@/lib/locales'

export function generateStaticParams() {
	return locales.map((code: string) => ({ lang: code }))
}

export default async function Layout({ children }: LayoutProps<'/[lang]'>) {
	return (
		<html lang={await lang()}>
			<body>{children}</body>
		</html>
	)
}
```

## Gotchas

- The proxy reads two letters; extend it for `pt-BR`.
- Paths with a dot skip it, so `/x.txt` reaches `[lang]`.

## Sources

- [Internationalization](https://nextjs.org/docs/app/guides/internationalization)
- [next/root-params](https://nextjs.org/docs/app/api-reference/functions/next-root-params)
