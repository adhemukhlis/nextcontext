import { type NextRequest, NextResponse } from 'next/server'
import { isLocale } from '@/lib/locales'

export function proxy({ headers, nextUrl }: NextRequest) {
	const accepted = (headers.get('accept-language') ?? '')
		.split(',')
		.map((part) => {
			const [tag, quality] = part.trim().split(/\s*;\s*q=/)
			return { code: tag.slice(0, 2).toLowerCase(), quality: quality ? Number(quality) : 1 }
		})
		.filter(({ quality }) => quality > 0)
		.sort((a, b) => b.quality - a.quality)
	const locale = accepted.map(({ code }) => code).find(isLocale) ?? 'en'
	const url = nextUrl.clone()
	url.pathname = `/${locale}${nextUrl.pathname === '/' ? '' : nextUrl.pathname}`
	return NextResponse.redirect(url)
}

export const config = { matcher: ['/', '/about'] }
