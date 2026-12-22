---
title: Multilingual Site
description: Build a site in two languages with static pages per locale, typed dictionaries, Intl formatting and hreflang, without a library
order: 8
updated: 2026-12-22
---

An events page in English and Indonesian. Each language has its own static pages, and a missing translation is a type error.

## Applies

- [Internationalization](/routing/internationalization): the locale is the first URL segment
- [Caching With Cache Components](/caching/caching-cache-components): cached content per language
- [Metadata and SEO](/discoverable/metadata-seo): canonical and `hreflang` links

## Steps

### 1. List the locales and translate

`Dictionary` comes from the default language, so TypeScript finds gaps. Plurals use the categories of `Intl.PluralRules`; Indonesian has only `other`.

```ts
// src/lib/locales.ts
export const locales = ['en', 'id'] as const // default first
export type Locale = (typeof locales)[number]
export function isLocale(value = ''): value is Locale {
	return locales.some((locale) => locale === value)
}

/** Every language, for `hreflang`. */
export function languages(path: string) {
	return { ...Object.fromEntries(locales.map((locale) => [locale, `/${locale}${path}`])), 'x-default': `/${locales[0]}${path}` }
}
```

```ts
// src/dictionaries/en.ts
export type Plural = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>

export const en = {
	title: 'Events',
	seats: { one: '{count} seat left', other: '{count} seats left' } as Plural,
}
export type Dictionary = typeof en
```

```ts
// src/dictionaries/id.ts
import type { Dictionary } from '@/dictionaries/en'

export const id: Dictionary = {
	title: 'Acara',
	seats: { other: 'Sisa {count} kursi' },
}
```

### 2. Read the locale in one place

`lang()` works in Server Components and cached functions, so nothing passes the locale down.

```ts
// src/lib/i18n.ts
import { notFound } from 'next/navigation'
import { lang } from 'next/root-params'
import { type Dictionary, type Plural, en } from '@/dictionaries/en'
import { id } from '@/dictionaries/id'
import { type Locale, isLocale } from '@/lib/locales'

const dictionaries: Record<Locale, Dictionary> = { en, id }

export async function getLocale(): Promise<Locale> {
	const locale = await lang()
	if (!isLocale(locale)) notFound()
	return locale
}

export async function getI18n() {
	const locale = await getLocale()
	const date = new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'Asia/Jakarta' })
	const rules = new Intl.PluralRules(locale)
	return {
		t: dictionaries[locale],
		date: (value: string) => date.format(new Date(value)),
		plural: (forms: Plural, count: number) => (forms[rules.select(count)] ?? forms.other).replace('{count}', count.toLocaleString(locale)),
	}
}
```

### 3. Load content per language

`lang()` makes the locale part of the cache key.

```ts
// src/lib/events.ts
import 'server-only'
import { cacheLife, cacheTag } from 'next/cache'
import { getLocale } from '@/lib/i18n'

// Replace with a query that joins the translation for the locale.
const events = [
	{ slug: 'jazz', name: { en: 'Jazz Night', id: 'Malam Jazz' }, startsAt: '2027-01-16T19:00:00+07:00', seats: 1 },
	{ slug: 'batik', name: { en: 'Batik Class', id: 'Kelas Batik' }, startsAt: '2027-01-23T10:00:00+07:00', seats: 1_200 },
]

export async function getEvents() {
	'use cache'
	cacheLife('hours')
	cacheTag('events')
	const locale = await getLocale()
	return events.map((event) => ({ ...event, name: event.name[locale] }))
}
```

### 4. Add the layout, the switcher and the page

The layout in `[lang]` is the root layout, with none above.

```tsx
// src/app/[lang]/layout.tsx
import type { Metadata } from 'next'
import { LanguageSwitcher } from '@/app/[lang]/_components/language-switcher'
import { getLocale } from '@/lib/i18n'
import { locales } from '@/lib/locales'

export const metadata: Metadata = { metadataBase: new URL(process.env.APP_URL ?? 'http://localhost:3000') }

export function generateStaticParams() {
	return locales.map((lang) => ({ lang }))
}

export default async function Layout({ children }: LayoutProps<'/[lang]'>) {
	return (
		<html lang={await getLocale()}>
			<body>
				<LanguageSwitcher />
				{children}
			</body>
		</html>
	)
}
```

```tsx
// src/app/[lang]/_components/language-switcher.tsx
'use client'
import type { Route } from 'next'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type Locale, locales } from '@/lib/locales'

const names: Record<Locale, string> = { en: 'English', id: 'Bahasa Indonesia' }

export function LanguageSwitcher() {
	const [, current, ...rest] = usePathname().split('/')
	return (
		<nav aria-label="Language">
			{locales.map((locale) => (
				<Link key={locale} href={`/${[locale, ...rest].join('/')}` as Route} lang={locale} aria-current={locale === current || undefined}>
					{names[locale]}
				</Link>
			))}
		</nav>
	)
}
```

```tsx
// src/app/[lang]/events/page.tsx
import type { Metadata } from 'next'
import { getEvents } from '@/lib/events'
import { getI18n, getLocale } from '@/lib/i18n'
import { languages } from '@/lib/locales'

export async function generateMetadata(): Promise<Metadata> {
	const { t } = await getI18n()
	return { title: t.title, alternates: { canonical: `/${await getLocale()}/events`, languages: languages('/events') } }
}

export default async function Page() {
	const [{ t, date, plural }, events] = await Promise.all([getI18n(), getEvents()])
	return (
		<main>
			<h1>{t.title}</h1>
			<ul>
				{events.map(({ slug, name, startsAt, seats }) => (
					<li key={slug}>{name}: {date(startsAt)}, {plural(t.seats, seats)}</li>
				))}
			</ul>
		</main>
	)
}
```

### 5. Redirect visitors without a locale

```ts
// src/proxy.ts
import { type NextRequest, NextResponse } from 'next/server'
import { isLocale, locales } from '@/lib/locales'

export function proxy({ headers, nextUrl }: NextRequest) {
	if (isLocale(nextUrl.pathname.split('/')[1])) return
	const accepted = (headers.get('accept-language') ?? '').split(',').map((part) => part.trim().slice(0, 2).toLowerCase())
	const url = nextUrl.clone()
	url.pathname = `/${accepted.find(isLocale) ?? locales[0]}${nextUrl.pathname}`
	return NextResponse.redirect(url)
}

export const config = { matcher: '/((?!_next|api|.*\\..*).*)' }
```

## Check

- `next build` lists `/en/events` and `/id/events` as static (○).
- `/events` goes to `/id/events` for an Indonesian browser, and to `/en/events` for a French one.
- The pages show "1,200 seats left" and "Sisa 1.200 kursi".
- The switcher keeps the page and changes `<html lang>`.

## Before production

- Remember an explicit choice in a cookie, and read it in `proxy.ts` before `Accept-Language`.
- `lang()` does not work in Server Actions; pass the locale as an argument.

## Sources

- [Internationalization](https://nextjs.org/docs/app/guides/internationalization)
- [next/root-params](https://nextjs.org/docs/app/api-reference/functions/next-root-params)
