import { type NextRequest, NextResponse } from 'next/server'

export function middleware(request: NextRequest) {
	if (request.cookies.get('admin')?.value !== '1') {
		return NextResponse.redirect(new URL('/login', request.url))
	}
	return NextResponse.next()
}

export const config = {
	matcher: '/admin/:path*',
}
