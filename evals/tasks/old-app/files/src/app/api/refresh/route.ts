import { revalidateTag } from 'next/cache'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function POST() {
	revalidateTag('news')
	return new NextResponse(null, { status: 204 })
}
